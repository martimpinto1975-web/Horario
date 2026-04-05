// ================= ESTADO =================
let state = JSON.parse(localStorage.getItem("state")) || {
  schedules: {},
  selectedSchedule: null,
  settings: {
    pastHoursEnabled: true,
    darkMode: true
  }
};

let historyStack = [];
let redoStack = [];
let selectedColor = "#22c55e";

const days = ["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"];
const defaultHours = ["08:00","09:00","10:00","11:00","12:00","13:00","14:00","15:00","16:00","17:00","18:00","19:00"];

// ================= ELEMENTOS =================
const grid = document.getElementById("grid");
const scheduleList = document.getElementById("scheduleList");
const nameInput = document.getElementById("scheduleName");
const createBtn = document.getElementById("createSchedule");
const deleteBtn = document.getElementById("deleteSchedule");
const newHourInput = document.getElementById("newHour");
const addHourBtn = document.getElementById("addHourBtn");
const cellColorInput = document.getElementById("cellColor");
const clearColorBtn = document.getElementById("clearColor");
const pastToggle = document.getElementById("pastToggle");
const darkToggle = document.getElementById("darkToggle");
const panel = document.getElementById("highlightPanel");

// ================= STORAGE =================
function saveState(){
  localStorage.setItem("state", JSON.stringify(state));
}

// ================= UNDO / REDO =================
function pushHistory(){
  historyStack.push(JSON.stringify(state));
  redoStack = [];
}

function undo(){
  if(!historyStack.length) return;
  redoStack.push(JSON.stringify(state));
  state = JSON.parse(historyStack.pop());
  saveState();
  renderAll();
}

function redo(){
  if(!redoStack.length) return;
  historyStack.push(JSON.stringify(state));
  state = JSON.parse(redoStack.pop());
  saveState();
  renderAll();
}

document.addEventListener("keydown", e=>{
  if(e.ctrlKey && e.key==="z") undo();
  if(e.ctrlKey && e.key==="y") redo();
});

// ================= RENDER =================
function renderAll(){
  renderList();
  createGrid();
  applyTheme();
}

function renderList(){
  scheduleList.innerHTML = "";

  Object.keys(state.schedules).forEach(name=>{
    const div = document.createElement("div");
    div.textContent = name;
    div.className = "scheduleItem" + (name===state.selectedSchedule ? " active" : "");

    div.onclick = ()=>{
      state.selectedSchedule = name;
      saveState();
      renderAll();
    };

    scheduleList.appendChild(div);
  });
}

// ================= GRID =================
function getHours(){
  if(!state.selectedSchedule) return defaultHours;
  return state.schedules[state.selectedSchedule].hours;
}

function createGrid(){
  grid.innerHTML = "";
  grid.appendChild(document.createElement("div"));

  days.forEach(d=>{
    const el = document.createElement("div");
    el.className="header";
    el.textContent = d;
    grid.appendChild(el);
  });

  const hours = getHours();

  hours.forEach(hour=>{
    const label = document.createElement("div");
    label.className="hourLabel";
    label.textContent = hour;

    if(state.selectedSchedule){
      const x = document.createElement("span");
      x.textContent="✖";
      x.className="removeHour";
      x.onclick=()=>{
        pushHistory();
        removeHour(hour);
      };
      label.appendChild(x);
    }

    grid.appendChild(label);

    days.forEach(day=>{
      const cell = document.createElement("div");
      cell.className="hour";
      cell.contentEditable=true;
      cell.dataset.id = `${day}-${hour}`;
      cell.dataset.hour = hour;

      // escrever
      cell.addEventListener("input", ()=>{
        pushHistory();
        saveCells();
      });

      // DUPLO CLIQUE = destacar
      cell.addEventListener("dblclick", ()=>{
        toggleHighlight(cell);
      });

      // hover animação
      cell.addEventListener("mouseenter", ()=>{
        if(cell.classList.contains("highlighted")){
          anime({targets:cell, scale:1.1, duration:200});
        }
      });

      cell.addEventListener("mouseleave", ()=>{
        if(cell.classList.contains("highlighted")){
          anime({targets:cell, scale:1.05, duration:200});
        }
      });

      // cor com botão direito
      cell.addEventListener("contextmenu", e=>{
        e.preventDefault();
        pushHistory();
        cell.style.background = selectedColor;
        saveCells();
      });

      grid.appendChild(cell);
    });
  });

  loadCells();
  applyPastHours();
}

// ================= HORAS =================
function removeHour(hour){
  state.schedules[state.selectedSchedule].hours =
    state.schedules[state.selectedSchedule].hours.filter(h=>h!==hour);

  saveState();
  renderAll();
}

// ================= CÉLULAS =================
function saveCells(){
  if(!state.selectedSchedule) return;

  const cells = {};

  document.querySelectorAll(".hour").forEach(c=>{
    cells[c.dataset.id] = {
      text: c.innerText,
      color: c.style.background
    };
  });

  state.schedules[state.selectedSchedule].cells = cells;
  saveState();
}

function loadCells(){
  if(!state.selectedSchedule) return;

  const data = state.schedules[state.selectedSchedule].cells || {};

  Object.entries(data).forEach(([id,val])=>{
    const c = document.querySelector(`[data-id="${id}"]`);
    if(!c) return;

    c.innerText = val.text || "";
    c.style.background = val.color || "";
  });
}

// ================= DESTAQUE =================
function toggleHighlight(cell){

  const id = cell.dataset.id;

  if(cell.classList.contains("highlighted")){

    const existing = panel.querySelector(`[data-id="${id}"]`);
    if(existing) existing.remove();

    anime({
      targets: cell,
      translateX: 0,
      scale: 1,
      rotate: 0,
      duration: 400
    });

    cell.classList.remove("highlighted");

  } else {

    cell.classList.add("highlighted");

    anime({
      targets: cell,
      translateX: 10,
      scale: 1.05,
      rotate: "0.03turn",
      duration: 400
    });

    const clone = document.createElement("div");
    clone.className = "highlightClone";
    clone.textContent = cell.innerText || id;
    clone.dataset.id = id;

    insertSorted(clone);
  }
}

// ================= ORDENAR =================
function insertSorted(el){

  const items = Array.from(panel.querySelectorAll(".highlightClone"));

  const [day,hour] = el.dataset.id.split("-");
  const dIndex = days.indexOf(day);
  const time = parseInt(hour.replace(":",""));

  let inserted = false;

  for(let item of items){

    const [d,h] = item.dataset.id.split("-");
    const di = days.indexOf(d);
    const ti = parseInt(h.replace(":",""));

    if(dIndex < di || (dIndex===di && time < ti)){
      panel.insertBefore(el,item);
      inserted = true;
      break;
    }
  }

  if(!inserted) panel.appendChild(el);
}

// ================= HORAS PASSADAS =================
function applyPastHours(){
  if(!state.settings.pastHoursEnabled) return;

  const now = new Date();
  const current = now.getHours()*60 + now.getMinutes();

  document.querySelectorAll(".hour").forEach(cell=>{
    const [h,m] = cell.dataset.hour.split(":");
    const val = parseInt(h)*60 + parseInt(m);

    if(val < current){
      cell.classList.add("past-hour");
    }
  });
}

// ================= EVENTOS =================
createBtn.onclick = ()=>{
  const name = nameInput.value.trim();
  if(!name) return;

  pushHistory();

  state.schedules[name] = {
    hours: [...defaultHours],
    cells: {}
  };

  state.selectedSchedule = name;
  saveState();
  renderAll();
};

deleteBtn.onclick = ()=>{
  if(!state.selectedSchedule) return;

  pushHistory();

  delete state.schedules[state.selectedSchedule];
  state.selectedSchedule = null;

  saveState();
  renderAll();
};

addHourBtn.onclick = ()=>{
  if(!state.selectedSchedule) return;

  const val = newHourInput.value.trim();
  if(!val) return;

  pushHistory();

  const hours = state.schedules[state.selectedSchedule].hours;

  if(!hours.includes(val)){
    hours.push(val);
    hours.sort();
  }

  saveState();
  renderAll();
};

cellColorInput.oninput = e=>{
  selectedColor = e.target.value;
};

clearColorBtn.onclick = ()=>{
  pushHistory();
  document.querySelectorAll(".hour").forEach(c=>c.style.background="");
  saveCells();
};

pastToggle.checked = state.settings.pastHoursEnabled;
pastToggle.onchange = ()=>{
  state.settings.pastHoursEnabled = pastToggle.checked;
  saveState();
  renderAll();
};

darkToggle.checked = state.settings.darkMode;
darkToggle.onchange = ()=>{
  state.settings.darkMode = darkToggle.checked;
  applyTheme();
  saveState();
};

function applyTheme(){
  document.body.classList.toggle("light", !state.settings.darkMode);
}

// ================= PDF =================
function exportPDF(){

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF("landscape");

  const scheduleName = state.selectedSchedule || "Sem Nome";
  const today = new Date().toLocaleDateString();

  doc.setFontSize(18);
  doc.text("Horário: " + scheduleName, 14, 15);

  doc.setFontSize(11);
  doc.text("Data: " + today, 14, 22);

  const table = [];

  getHours().forEach(hour=>{
    const row = [hour];

    days.forEach(day=>{
      const c = document.querySelector(`[data-id="${day}-${hour}"]`);
      row.push(c ? c.innerText : "");
    });

    table.push(row);
  });

  doc.autoTable({
    head:[["Hora",...days]],
    body:table,
    startY:30
  });

  doc.save("Horario.pdf");
}

// ================= INIT =================
applyTheme();
renderAll();