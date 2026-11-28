const STORAGE_KEY = "campusprint_requests_v1";
const table = document.getElementById("requestTable");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const typeFilter = document.getElementById("typeFilter");
const modal = document.getElementById("modalBackdrop");
const form = document.getElementById("requestForm");
const errorBox = document.getElementById("formError");
let requests = loadRequests();

function loadRequests(){
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}
function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(requests)); render(); }
function id(){ return "CP-" + Math.random().toString(36).slice(2,7).toUpperCase(); }
function dateLabel(value){ return new Date(value).toLocaleDateString(undefined,{day:"2-digit",month:"short",year:"numeric"}); }
function statusClass(status){ return {"Pending":"pending","In Progress":"progress","Ready":"ready","Completed":"completed"}[status] || "pending"; }
function escapeHTML(value){ return String(value).replace(/[&<>"']/g, ch => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[ch])); }

function render(){
  const query = searchInput.value.trim().toLowerCase();
  const status = statusFilter.value;
  const type = typeFilter.value;
  const filtered = requests.filter(r =>
    (status === "all" || r.status === status) &&
    (type === "all" || r.printType === type) &&
    (r.title.toLowerCase().includes(query) || r.id.toLowerCase().includes(query))
  );
  table.innerHTML = filtered.map(r => `
    <tr>
      <td><span class="req-title">${escapeHTML(r.title)}</span><span class="req-id">${escapeHTML(r.id)}</span></td>
      <td><span class="detail-main">${escapeHTML(r.printType)} · ${escapeHTML(r.paper)}</span><span class="detail-sub">${r.pages} pages × ${r.copies} ${r.sides.toLowerCase()}</span></td>
      <td>${dateLabel(r.createdAt)}</td>
      <td><span class="status ${statusClass(r.status)}">${escapeHTML(r.status)}</span></td>
      <td><select class="action-select" data-status-id="${r.id}" aria-label="Update status for ${escapeHTML(r.title)}"><option ${r.status==="Pending"?"selected":""}>Pending</option><option ${r.status==="In Progress"?"selected":""}>In Progress</option><option ${r.status==="Ready"?"selected":""}>Ready</option><option ${r.status==="Completed"?"selected":""}>Completed</option></select><button class="delete-btn" data-delete-id="${r.id}" aria-label="Delete request">×</button></td>
    </tr>`).join("");
  document.getElementById("emptyState").classList.toggle("show", filtered.length===0);
  document.getElementById("requestCount").textContent = `${filtered.length} ${filtered.length===1?"request":"requests"}`;
  document.getElementById("totalStat").textContent = requests.length;
  document.getElementById("pendingStat").textContent = requests.filter(r=>r.status==="Pending").length;
  document.getElementById("progressStat").textContent = requests.filter(r=>r.status==="In Progress").length;
  document.getElementById("readyStat").textContent = requests.filter(r=>r.status==="Ready").length;
}
function openModal(){modal.classList.add("open");modal.setAttribute("aria-hidden","false");form.elements.title.focus();}
function closeModal(){modal.classList.remove("open");modal.setAttribute("aria-hidden","true");errorBox.textContent="";form.reset();}
function toast(message){const el=document.getElementById("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2600);}
document.getElementById("newRequestBtn").addEventListener("click",openModal);
document.getElementById("emptyNewBtn").addEventListener("click",openModal);
document.getElementById("closeModal").addEventListener("click",closeModal);
document.getElementById("cancelModal").addEventListener("click",closeModal);
modal.addEventListener("click",e=>{if(e.target===modal)closeModal();});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&modal.classList.contains("open"))closeModal();});
[searchInput,statusFilter,typeFilter].forEach(el=>el.addEventListener("input",render));
table.addEventListener("change",e=>{
  const select=e.target.closest("[data-status-id]");
  if(!select)return;
  const item=requests.find(r=>r.id===select.dataset.statusId);
  if(item){item.status=select.value;save();toast("Request status updated.");}
});
table.addEventListener("click",e=>{
  const button=e.target.closest("[data-delete-id]");
  if(!button)return;
  const item=requests.find(r=>r.id===button.dataset.deleteId);
  if(item && confirm(`Delete request "${item.title}"?`)){requests=requests.filter(r=>r.id!==item.id);save();toast("Request deleted.");}
});
form.addEventListener("submit",e=>{
  e.preventDefault();
  const data=new FormData(form);
  const pages=Number(data.get("pages")), copies=Number(data.get("copies"));
  if(!Number.isInteger(pages)||pages<1||pages>500||!Number.isInteger(copies)||copies<1||copies>50){errorBox.textContent="Enter pages (1–500) and copies (1–50).";return;}
  const title=String(data.get("title")).trim();
  if(!title){errorBox.textContent="Please enter a document title.";return;}
  requests.unshift({id:id(),title,printType:data.get("printType"),paper:data.get("paper"),pages,copies,sides:data.get("sides"),notes:String(data.get("notes")||"").trim(),status:"Pending",createdAt:new Date().toISOString()});
  save();closeModal();toast("Print request submitted successfully.");
});
render();
