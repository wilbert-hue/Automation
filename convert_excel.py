"""
Convert Excel dataset to value.json, volume.json, and segmentation_analysis.json.

Reads from the Industrial Automation Systems Market Excel file with hierarchical data:
  indent 0: Geography (Global, North America, U.S., ...)
  indent 1: Segment type (By Offering, By Solution, ...)
  indent 2: Sub-segment (Hardware, Software, ...)
  indent 3: Sub-sub-segment (Industrial Controllers & Computing Hardware, ...)
  indent 4: Leaf segment (PLC, PAC, ...)

Parent nodes with children include year data alongside child objects so the
json-processor can detect them as aggregated records.
"""
import json
import openpyxl

EXCEL_FILE = 'Copy of Dataset-Global Industrial Automation Systems Market.xlsx'
DATA_START_ROW = 18  # Row with "Row Labels" header; data begins row 19
YEARS = list(range(2021, 2034))  # 2021-2033


def read_sheet(sheet_name):
    """Read a Value/Volume sheet and return rows with hierarchy info."""
    wb = openpyxl.load_workbook(EXCEL_FILE, data_only=True)
    ws = wb[sheet_name]

    rows = []
    for row_idx in range(DATA_START_ROW + 1, ws.max_row + 1):
        label = ws.cell(row=row_idx, column=1).value
        if label is None:
            continue

        cell = ws.cell(row=row_idx, column=1)
        indent = int(cell.alignment.indent) if cell.alignment and cell.alignment.indent else 0

        year_data = {}
        has_data = False
        for i, year in enumerate(YEARS):
            val = ws.cell(row=row_idx, column=2 + i).value
            if val is not None:
                year_data[str(year)] = round(val, 1)
                has_data = True
            else:
                year_data[str(year)] = 0

        # CAGR from column 15 (exact value from sheet)
        cagr_val = ws.cell(row=row_idx, column=15).value
        if cagr_val is not None:
            year_data['CAGR'] = float(cagr_val)
            has_data = True

        label = label.strip() if isinstance(label, str) else str(label)

        rows.append({
            'row_idx': row_idx,
            'label': label,
            'indent': indent,
            'year_data': year_data if has_data else None,
        })

    wb.close()
    return rows


def find_rows_with_children(rows):
    """Return set of row indices whose next sibling level includes children."""
    has_children = set()
    for i, row in enumerate(rows):
        if row['year_data'] is None:
            continue
        indent = row['indent']
        for j in range(i + 1, len(rows)):
            next_indent = rows[j]['indent']
            if next_indent <= indent:
                break
            if next_indent == indent + 1:
                has_children.add(i)
                break
    return has_children


def build_json_tree(rows):
    """
    Build nested JSON from hierarchical rows using a stack-based tree builder.
    Supports arbitrary nesting depth (up to indent 4 / 5 levels under geography).
    """
    rows = [r for r in rows if r['label'] != 'Row Labels']
    child_indices = find_rows_with_children(rows)

    result = {}
    stack = [(-1, result)]

    for i, row in enumerate(rows):
        label = row['label']
        indent = row['indent']
        year_data = row['year_data']

        while len(stack) > 1 and stack[-1][0] >= indent:
            stack.pop()

        parent_dict = stack[-1][1]

        if indent == 0:
            if label not in result:
                result[label] = {}
            stack.append((indent, result[label]))
            continue

        if year_data is None:
            continue

        if i in child_indices:
            node = dict(year_data)
            parent_dict[label] = node
            stack.append((indent, node))
        else:
            parent_dict[label] = year_data

    return result


def build_segmentation_analysis(value_json):
    """Build structure-only JSON from value tree (no year data) for all geographies."""

    def strip_to_structure(node):
        if not isinstance(node, dict):
            return {}
        result = {}
        for key, val in node.items():
            if str(key).isdigit():
                continue
            if isinstance(val, dict):
                if all(str(k).isdigit() for k in val.keys()):
                    result[key] = {}
                else:
                    result[key] = strip_to_structure(val)
        return result

    return {geo: strip_to_structure(data) for geo, data in value_json.items()}


def main():
    print('Reading Value sheet...')
    value_rows = read_sheet('Value')
    print(f'  Found {len(value_rows)} rows')

    geos = [r['label'] for r in value_rows if r['indent'] == 0]
    print(f'  Geographies: {geos[:10]}... ({len(geos)} total)')

    print('\nBuilding value JSON with parent totals...')
    value_json = build_json_tree(value_rows)

    for geo in ['Global', 'North America']:
        if geo in value_json:
            print(f'  {geo}: {list(value_json[geo].keys())}')

    print('\nReading Volume sheet...')
    volume_rows = read_sheet('Volume')
    print(f'  Found {len(volume_rows)} rows')

    print('\nBuilding volume JSON...')
    volume_json = build_json_tree(volume_rows)

    print('\nBuilding segmentation_analysis.json...')
    seg_analysis = build_segmentation_analysis(value_json)

    print('\nWriting public/data/value.json...')
    with open('public/data/value.json', 'w') as f:
        json.dump(value_json, f, indent=2)

    print('Writing public/data/volume.json...')
    with open('public/data/volume.json', 'w') as f:
        json.dump(volume_json, f, indent=2)

    print('Writing public/data/segmentation_analysis.json...')
    with open('public/data/segmentation_analysis.json', 'w') as f:
        json.dump(seg_analysis, f, indent=2)

    print('\n=== Verification ===')

    offering = value_json.get('Global', {}).get('By Offering', {})
    hardware = offering.get('Hardware', {})
    hw_2021 = hardware.get('2021', 'MISSING')
    hw_cagr = hardware.get('CAGR', 'MISSING')
    hw_children = [k for k in hardware if not str(k).isdigit()]
    print(f'  Global > By Offering > Hardware:')
    print(f'    2021 total: {hw_2021}')
    print(f'    CAGR (sheet): {hw_cagr}')
    print(f'    Children: {hw_children[:3]}...')

    controllers = hardware.get('Industrial Controllers & Computing Hardware', {})
    ctrl_children = [k for k in controllers if not str(k).isdigit()]
    print(f'  Global > ... > Industrial Controllers:')
    print(f'    2021 total: {controllers.get("2021", "MISSING")}')
    print(f'    Leaf children: {ctrl_children}')

    seg_types = list(seg_analysis.get('Global', {}).keys())
    print(f'\n  Segmentation analysis segment types: {seg_types}')

    print('\nConversion complete!')


if __name__ == '__main__':
    main()
