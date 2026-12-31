export const analyze = function(raw) {
      const items = [], hosts = {}, schemes = {};
      const found = String(raw || "").match(/https?:\/\/[^\s"'<>)]+/g) || [];
      const sensitive = /token|key|secret|pass|auth|email|ssn|session/i;
      found.forEach((u, i) => {
        try {
          const p = new URL(u);
          hosts[p.host] = (hosts[p.host] || 0) + 1;
          schemes[p.protocol] = (schemes[p.protocol] || 0) + 1;
          if (p.protocol !== "https:") items.push({id:"INSECURE_SCHEME", level:"high", where:p.host, message:"URL uses " + p.protocol});
          const seen = new Set();
          for (const [k, v] of p.searchParams) {
            if (seen.has(k)) items.push({id:"DUPLICATE_PARAM", level:"warn", where:p.pathname, message:"Repeated query parameter '" + k + "'"});
            seen.add(k);
            if (sensitive.test(k)) items.push({id:"SENSITIVE_PARAM", level:"high", where:p.host + p.pathname, message:"Sensitive value in query parameter '" + k + "'"});
          }
        } catch (e) { items.push({id:"INVALID_URL", level:"warn", where:"#" + (i+1), message:"Cannot parse URL"}); }
      });
      return {
        tool: "url-audit",
        summary: "Inspected " + found.length + " URLs across " + Object.keys(hosts).length + " hosts.",
        metrics: {urls:found.length, hosts:Object.keys(hosts).length, findings:items.length, schemes},
        items
      };
    };
export function formatText(r){
  const lines = ["=== URL Audit ===", r.summary || "", ""];
  if (r.metrics) lines.push("Metrics: " + Object.entries(r.metrics).filter(([,v]) => typeof v !== "object").map(([k,v]) => k + "=" + v).join(", "));
  const items = Array.isArray(r.items) ? r.items : [];
  lines.push("", "Findings (" + items.length + "):");
  items.forEach((f, i) => lines.push((i + 1) + "). [" + (f.level || "info") + "] " + (f.where || "-") + " " + (f.id || "") + ": " + (f.message || "")));
  return lines.join("\n");
}
export function formatJson(r){ return JSON.stringify(r, null, 2); }
