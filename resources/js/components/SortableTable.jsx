import React, { useMemo, useState } from 'react';
import { Table } from 'react-bootstrap';

function extractText(node) {
  if (node === null || node === undefined || typeof node === 'boolean') {
    return '';
  }
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractText).join(' ');
  }
  if (React.isValidElement(node)) {
    return extractText(node.props?.children);
  }
  return '';
}

function parseSortableValue(raw) {
  const text = String(raw ?? '').replace(/\s+/g, ' ').trim();
  if (!text || text === '-') {
    return { empty: true, type: 'empty', value: '' };
  }

  // Date format: DD/MM/YYYY or DD/MM/YYYY HH:mm
  const dateMatch = text.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2}))?/);
  if (dateMatch) {
    const [, dd, mm, yyyy, hh = '00', min = '00'] = dateMatch;
    const ts = Number(`${yyyy}${mm}${dd}${hh}${min}`);
    if (!Number.isNaN(ts)) {
      return { empty: false, type: 'number', value: ts };
    }
  }

  // ISO Date format: YYYY-MM-DD
  const isoDateMatch = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoDateMatch) {
    const [, yyyy, mm, dd] = isoDateMatch;
    const ts = Number(`${yyyy}${mm}${dd}`);
    if (!Number.isNaN(ts)) {
      return { empty: false, type: 'number', value: ts };
    }
  }

  // Leading #sequence or #ID (e.g. "#12 · SJ-...")
  const hashNumMatch = text.match(/^#(\d+)\b/);
  if (hashNumMatch) {
    return { empty: false, type: 'number', value: Number(hashNumMatch[1]) };
  }

  // Currency or numeric quantity (e.g. "Rp 1.500.000", "8.500 Kg", "540,000 MT", "6 SB", "Susut 0,50%")
  const numericCandidate = text
    .replace(/^Rp\s*/i, '')
    .replace(/^Susut\s*/i, '')
    .match(/^(-?\d{1,3}(?:\.\d{3})*(?:,\d+)?|-?\d+(?:[.,]\d+)?)(?:\s*(?:%|Kg|MT|SB|ROLL|UNIT|Kapal|Data|Ritase|DO)\b|$)/i);

  if (numericCandidate) {
    const rawNum = numericCandidate[1];
    let normalized = rawNum;
    if (/^\-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(rawNum)) {
      normalized = rawNum.replace(/\./g, '').replace(',', '.');
    } else if (rawNum.includes(',') && !rawNum.includes('.')) {
      normalized = rawNum.replace(',', '.');
    }
    const num = Number(normalized);
    if (!Number.isNaN(num)) {
      return { empty: false, type: 'number', value: num };
    }
  }

  return { empty: false, type: 'string', value: text.toLowerCase() };
}

export function compareSortValues(aRaw, bRaw, direction = 'asc') {
  const a = typeof aRaw === 'number' ? { empty: false, type: 'number', value: aRaw } : parseSortableValue(aRaw);
  const b = typeof bRaw === 'number' ? { empty: false, type: 'number', value: bRaw } : parseSortableValue(bRaw);

  if (a.empty && b.empty) return 0;
  if (a.empty) return 1;
  if (b.empty) return -1;

  let cmp = 0;
  if (a.type === 'number' && b.type === 'number') {
    cmp = a.value - b.value;
  } else {
    cmp = String(a.value).localeCompare(String(b.value), 'id', {
      numeric: true,
      sensitivity: 'base',
    });
  }

  return direction === 'asc' ? cmp : -cmp;
}

export function SortIcon({ active, direction }) {
  if (!active) {
    return <i className="bi bi-arrow-down-up ms-1 sort-indicator-idle" aria-hidden="true" />;
  }
  return (
    <i
      className={`bi ${direction === 'asc' ? 'bi-caret-up-fill' : 'bi-caret-down-fill'} ms-1 text-primary`}
      aria-hidden="true"
    />
  );
}

const NON_SORTABLE_LABELS = new Set(['', 'aksi', 'action', 'actions']);

export function isAlreadySortedAsc(values) {
  let hasDifference = false;
  for (let i = 1; i < values.length; i += 1) {
    const cmp = compareSortValues(values[i - 1], values[i], 'asc');
    if (cmp > 0) {
      return false;
    }
    if (cmp < 0) {
      hasDifference = true;
    }
  }
  return hasDifference;
}

export default function SortableTable({ children, disableSort = false, ...tableProps }) {
  const [sortState, setSortState] = useState({ colIndex: null, direction: 'asc' });

  const extractColumnValues = (colIndex) => {
    const values = [];
    React.Children.forEach(children, (child) => {
      if (!React.isValidElement(child) || child.type !== 'tbody') {
        return;
      }
      const flatRows = React.Children.toArray(child.props.children);
      flatRows.forEach((row) => {
        if (!React.isValidElement(row) || row.type !== 'tr') {
          return;
        }
        const cells = React.Children.toArray(row.props.children).filter(React.isValidElement);
        if (cells.length === 0 || cells.some((c) => Number(c.props?.colSpan || 1) > 1)) {
          return;
        }
        const targetCell = cells[colIndex];
        values.push(targetCell ? extractText(targetCell.props?.children) : '');
      });
    });
    return values;
  };

  const handleSort = (colIndex) => {
    setSortState((prev) => {
      if (prev.colIndex === colIndex) {
        return { colIndex, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      const colValues = extractColumnValues(colIndex);
      const initialDirection = isAlreadySortedAsc(colValues) ? 'desc' : 'asc';
      return { colIndex, direction: initialDirection };
    });
  };

  const enhancedChildren = useMemo(() => {
    if (disableSort) {
      return children;
    }

    return React.Children.map(children, (child) => {
      if (!React.isValidElement(child)) {
        return child;
      }

      // Enhance <thead> <th> cells with click handlers and sort indicators
      if (child.type === 'thead') {
        const theadRows = React.Children.map(child.props.children, (tr) => {
          if (!React.isValidElement(tr) || tr.type !== 'tr') {
            return tr;
          }

          let colIdx = 0;
          const thCells = React.Children.map(tr.props.children, (th) => {
            if (!React.isValidElement(th)) {
              return th;
            }
            const currentCol = colIdx;
            const span = Number(th.props?.colSpan || 1);
            colIdx += span;

            if (th.type !== 'th' || span > 1 || th.props['data-nosort']) {
              return th;
            }

            const labelText = extractText(th.props.children).trim().toLowerCase();
            if (NON_SORTABLE_LABELS.has(labelText)) {
              return th;
            }

            const isActive = sortState.colIndex === currentCol;
            const existingClass = th.props.className || '';
            const isRightAligned = existingClass.includes('text-end');

            return React.cloneElement(th, {
              ...th.props,
              role: 'button',
              tabIndex: 0,
              'aria-sort': isActive ? (sortState.direction === 'asc' ? 'ascending' : 'descending') : 'none',
              className: `${existingClass} sortable-th ${isActive ? 'sortable-th-active' : ''}`.trim(),
              onClick: (e) => {
                th.props.onClick?.(e);
                handleSort(currentCol);
              },
              onKeyDown: (e) => {
                th.props.onKeyDown?.(e);
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleSort(currentCol);
                }
              },
              children: (
                <span className={`d-inline-flex align-items-center ${isRightAligned ? 'justify-content-end' : ''}`}>
                  <span>{th.props.children}</span>
                  <SortIcon active={isActive} direction={sortState.direction} />
                </span>
              ),
            });
          });

          return React.cloneElement(tr, tr.props, thCells);
        });

        return React.cloneElement(child, child.props, theadRows);
      }

      // Sort <tbody> <tr> rows when a column is active
      if (child.type === 'tbody' && sortState.colIndex !== null) {
        const flatRows = React.Children.toArray(child.props.children);
        const sortableRows = [];
        const fixedRows = [];

        flatRows.forEach((row, originalIdx) => {
          if (!React.isValidElement(row) || row.type !== 'tr') {
            fixedRows.push(row);
            return;
          }
          const cells = React.Children.toArray(row.props.children).filter(React.isValidElement);
          const hasColSpan = cells.some((c) => Number(c.props?.colSpan || 1) > 1);
          if (hasColSpan || cells.length === 0) {
            fixedRows.push(row);
            return;
          }

          const targetCell = cells[sortState.colIndex];
          const sortText = targetCell ? extractText(targetCell.props?.children) : '';
          sortableRows.push({ row, sortText, originalIdx });
        });

        sortableRows.sort((a, b) => {
          const cmp = compareSortValues(a.sortText, b.sortText, sortState.direction);
          return cmp !== 0 ? cmp : a.originalIdx - b.originalIdx;
        });

        return React.cloneElement(
          child,
          child.props,
          [...sortableRows.map((item) => item.row), ...fixedRows],
        );
      }

      return child;
    });
  }, [children, disableSort, sortState]);

  return <Table {...tableProps}>{enhancedChildren}</Table>;
}
