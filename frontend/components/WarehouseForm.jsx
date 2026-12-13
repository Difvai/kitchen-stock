import React, { useEffect, useId, useRef, useState } from 'react';
import Icon from './Icon.jsx';

export function WarehouseField({ label, field, hint, icon, children }) {
  const { error, ...control } = field;
  const dateInput = useRef(null);
  const hasCalendar = children.props.type === 'date' && typeof HTMLInputElement.prototype.showPicker === 'function';
  const hintId = hint && control.id + '-hint';
  const errorId = error && control.id + '-error';
  return (
    <div className="warehouse-field">
      <label htmlFor={control.id}>{label}</label>
      <div className="warehouse-control">
        {icon && <Icon name={icon} size={22} />}
        {React.cloneElement(children, {
          ...control,
          ...(hasCalendar && { ref: dateInput, 'data-calendar': true }),
          required: true,
          'aria-invalid': Boolean(error),
          'aria-describedby': [hintId, errorId].filter(Boolean).join(' ') || undefined
        })}
        {icon && children.type === 'select' && (
          <span className="warehouse-chevron" aria-hidden="true"><Icon name="chevron" size={23} /></span>
        )}
        {hasCalendar && (
          <button type="button" className="warehouse-calendar" aria-label={'Открыть календарь — ' + label}
            onClick={() => {
              dateInput.current.focus({ preventScroll: true });
              dateInput.current.showPicker();
            }}>
            <Icon name="datePicker" size={22} />
          </button>
        )}
      </div>
      {hint && <p className="warehouse-hint" id={hintId}>{hint}</p>}
      {error && <p className="warehouse-error" id={errorId}>{error}</p>}
    </div>
  );
}

export function WarehouseDemoNote({ className = 'warehouse-hint' }) {
  return <p className={className}>Демоизменения сбросятся при перезагрузке страницы.</p>;
}

export default function WarehouseForm({
  initialValues, draft, validate, save, complete, submitLabel, pendingLabel,
  success, empty, blocked, notice, showDemoNote = true, onPendingChange, children
}) {
  const prefix = useId();
  const localDraft = useState(initialValues);
  const [values, setValues] = draft ?? localDraft;
  const [validateFields, setValidateFields] = useState(false);
  const [submission, setSubmission] = useState(null);
  const inFlight = useRef(false);
  const status = useRef(null);
  const errors = validateFields ? validate(values) : {};
  const pending = submission?.state === 'pending';
  const saved = submission?.state === 'saved';
  const emptyForm = Boolean(empty);

  useEffect(() => {
    if (saved && emptyForm) status.current?.focus();
  }, [saved, emptyForm]);

  function field(name) {
    return {
      id: prefix + '-' + name,
      name,
      value: values[name],
      error: errors[name],
      onChange(event) {
        const { value } = event.currentTarget;
        setValues(current => ({ ...current, [name]: value }));
        setSubmission(null);
      }
    };
  }

  async function submit(event) {
    event.preventDefault();
    if (inFlight.current || empty || blocked) return;

    const firstError = Object.keys(validate(values))[0];
    if (firstError) {
      const control = event.currentTarget.elements.namedItem(firstError);
      setValidateFields(true);
      setSubmission(null);
      requestAnimationFrame(() => control?.focus());
      return;
    }

    inFlight.current = true;
    onPendingChange?.(true);
    setValidateFields(false);
    setSubmission({ state: 'pending' });
    try {
      const result = await save(values);
      setValues(complete ? complete(values) : initialValues);
      setSubmission({ state: 'saved', result });
    } catch (error) {
      setSubmission({
        state: 'failed',
        message: error?.error?.message ?? 'Не удалось сохранить данные. Повторите отправку.'
      });
    } finally {
      inFlight.current = false;
      onPendingChange?.(false);
    }
  }

  return (
    <form className="warehouse-form" method="post" noValidate onSubmit={submit}>
      {notice}
      {empty || (
        <>
          <fieldset className="warehouse-fields" disabled={pending}>
            {children(values, field)}
          </fieldset>
          <button className="action-link warehouse-submit" type="submit" aria-disabled={pending || Boolean(blocked)}>
            {pending ? pendingLabel : submitLabel}
          </button>
        </>
      )}
      <div className="warehouse-feedback">
        <div className="warehouse-success" ref={status} role="status" tabIndex={empty && saved ? -1 : undefined}>
          {saved && success(submission.result)}
        </div>
        <p className="warehouse-error" role="alert">
          {submission?.state === 'failed' && submission.message}
        </p>
      </div>
      {showDemoNote && <WarehouseDemoNote />}
    </form>
  );
}
