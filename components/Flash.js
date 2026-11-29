export default function Flash({ sp }) {
  if (sp?.err) return <p className="flash err" role="alert">{sp.err}</p>;
  if (sp?.msg) return <p className="flash ok" role="status">{sp.msg}</p>;
  return null;
}
