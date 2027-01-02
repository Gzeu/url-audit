import { runPipeline, formatText, formatJson, formatMarkdown, formatSarif, compareReports } from '../src/core.js';
const $ = function(id){ return document.getElementById(id); };
let last = null, baseline = null;
const EXAMPLE = "API=http://api.example.com/v1\nCALLBACK=https://example.com/cb?token=abc&token=def&email=a@b.co\nWEBHOOK=https://example.com/hook\n";

function render(){
  last = runPipeline($('input').value || '');
  const m = last.metrics || {};
  $('scoreEl').textContent = last.score + '/100';
  $('gradeEl').textContent = last.grade;
  $('findingsEl').textContent = String((last.items || []).length);
  $('linesEl').textContent = String(m.lines || 0);
  $('scoreBar').style.width = last.score + '%';
  $('output').textContent = formatText(last);
  $('reportOut').textContent = exportText();
  renderFindings();
  renderDiff();
}
function exportText(){
  const f = $('formatSel') ? $('formatSel').value : 'json';
  if (f === 'md') return formatMarkdown(last);
  if (f === 'sarif') return formatSarif(last);
  return formatJson(last);
}
function renderFindings(){
  const lv = $('levelSel') ? $('levelSel').value : 'all';
  const items = (last && last.items || []).filter(function(f){ return lv === 'all' || f.level === lv; });
  $('findingsList').innerHTML = items.length ? items.map(function(f){
    return '<div class="finding ' + (f.level || 'info') + '"><div class="top"><span class="id">' + esc(f.id || 'RULE') + '</span><span class="where">' + esc(f.where || '-') + '</span></div><div>' + esc(f.message || '') + '</div>' + (f.fix ? '<div class="fix">' + esc(f.fix) + '</div>' : '') + '</div>';
  }).join('') : '<div class="empty">No findings for this filter.</div>';
}
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
function renderDiff(){
  if (!baseline || !last) return;
  const d = compareReports(baseline, last);
  $('diffOut').textContent = 'Baseline score: ' + d.baselineScore + '/100\nCurrent score: ' + d.currentScore + '/100\nDelta: ' + (d.scoreDelta >= 0 ? '+' : '') + d.scoreDelta + '\nNew findings: ' + d.added.length + '\nResolved: ' + d.resolved.length + '\nRegression: ' + (d.regression ? 'yes' : 'no');
}
$('tabsEl').addEventListener('click', function(ev){
  const b = ev.target && ev.target.closest ? ev.target.closest('[data-tab]') : null;
  if (!b) return;
  this.querySelectorAll('button').forEach(function(x){ x.classList.toggle('on', x === b); });
  document.querySelectorAll('.tab').forEach(function(x){ x.classList.toggle('on', x.getAttribute('data-pane') === b.getAttribute('data-tab')); });
});
$('input').addEventListener('input', render);
$('exampleBtn').onclick = function(){ $('input').value = EXAMPLE; render(); };
$('clearBtn').onclick = function(){ $('input').value = ''; render(); };
$('compactBtn').onclick = function(){ $('output').textContent = last ? last.summary : ''; };
$('loadBtn').onclick = function(){ $('fileInput').click(); };
$('fileInput').onchange = async function(e){ $('input').value = await e.target.files[0].text(); render(); };
$('levelSel').onchange = renderFindings;
$('formatSel').onchange = function(){ $('reportOut').textContent = exportText(); };
$('captureBaseBtn').onclick = function(){ baseline = last; $('baselineOut').textContent = formatJson(baseline); renderDiff(); };
$('loadBaseBtn').onclick = function(){ $('baseFileInput').click(); };
$('baseFileInput').onchange = async function(e){ try{ baseline = JSON.parse(await e.target.files[0].text()); $('baselineOut').textContent = formatJson(baseline); renderDiff(); }catch(err){ alert('Invalid baseline JSON'); } };
$('copyBtn').onclick = function(){ navigator.clipboard.writeText($('reportOut').textContent); };
$('downloadBtn').onclick = function(){
  const ext = $('formatSel').value === 'json' ? 'json' : ($('formatSel').value === 'sarif' ? 'sarif' : 'md');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([$('reportOut').textContent], { type: 'application/json' }));
  a.download = "url-audit-report." + ext; a.click();
};
render();
