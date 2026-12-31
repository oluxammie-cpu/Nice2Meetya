import s from './Me.module.css'
// A box for a few sentences, which says how much room there is
export const Long = ({ label, value, onChange, max = 300 }) => <label className={s.f}><span>{label}</span>
  <textarea className={s.input} rows={2} maxLength={max} value={value} onChange={onChange} />
  <small className={s.room300}>{value.length ? `${max - value.length} characters left` : `Up to ${max} characters`}</small></label>
