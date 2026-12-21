import { useEffect, useRef } from 'react';
import TomSelect from 'tom-select';

export default function TomSelectInput({
  id,
  options = [],
  value,
  onChange,
  placeholder = 'Ketik atau pilih...',
  create = true,
  multiple = false,
  required = false,
}) {
  const selectRef = useRef(null);
  const tsRef = useRef(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const el = selectRef.current;
    if (!el) {
      return undefined;
    }

    const instance = new TomSelect(el, {
      create,
      persist: false,
      plugins: multiple ? ['remove_button'] : [],
      placeholder,
      onChange(val) {
        onChangeRef.current?.(val);
      },
    });
    tsRef.current = instance;

    return () => {
      instance.destroy();
      tsRef.current = null;
    };
  }, [create, multiple, placeholder]);

  useEffect(() => {
    const ts = tsRef.current;
    if (!ts) {
      return;
    }

    options.forEach((opt) => {
      const item = typeof opt === 'string' ? { value: opt, text: opt } : opt;
      if (!ts.options[item.value]) {
        ts.addOption(item);
      }
    });
    ts.refreshOptions(false);
  }, [options]);

  useEffect(() => {
    const ts = tsRef.current;
    if (!ts) {
      return;
    }
    const current = ts.getValue();
    const target = value ?? (multiple ? [] : '');
    if (JSON.stringify(current) !== JSON.stringify(target)) {
      ts.setValue(target, true);
    }
  }, [value, multiple]);

  return (
    <select
      ref={selectRef}
      id={id}
      multiple={multiple}
      required={required}
      defaultValue={value}
      className="form-select form-select-sm"
    >
      {!multiple && <option value="">{placeholder}</option>}
      {options.map((opt) => {
        const item = typeof opt === 'string' ? { value: opt, text: opt } : opt;
        return (
          <option key={item.value} value={item.value}>
            {item.text}
          </option>
        );
      })}
    </select>
  );
}
