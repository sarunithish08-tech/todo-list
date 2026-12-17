/* =========================================================
   TaskFlow - app.js
   Structure of this file:
   1. Constants and state  (the single source of truth)
   2. Page elements
   3. Storage functions    (save / load)
   4. Task functions       (add / toggle / delete / clear / filter)
   5. Render function      (draws everything on the page)
   6. Event listeners      (including event delegation)
   7. Start the app
   ========================================================= */

/* ---------- 1. CONSTANTS AND STATE ---------- */

// The key name used to store our data in the browser's LocalStorage
const STORAGE_KEY = "taskflow.tasks";

// SINGLE SOURCE OF TRUTH: every task lives in this one array.
// Each task looks like: { id: 1700000000000, text: "Buy milk", completed: false }
// The page (HTML) is always drawn FROM this array, never the other way round.
let tasks = [];

// Which filter is selected: "all", "active" or "completed"
let currentFilter = "all";

// Remembers the id of the task that was just added, so only it animates in
let newTaskId = null;

/* ---------- 2. PAGE ELEMENTS ---------- */

const taskInput = document.getElementById("task-input");
const addBtn = document.getElementById("add-btn");
const errorMessage = document.getElementById("error-message");
const filtersBox = document.getElementById("filters");
const taskList = document.getElementById("task-list");
const emptyState = document.getElementById("empty-state");
const emptyTitle = document.getElementById("empty-title");
const emptyText = document.getElementById("empty-text");
const clearBtn = document.getElementById("clear-btn");
const footerText = document.getElementById("footer-text");
const todayDate = document.getElementById("today-date");

const countTotal = document.getElementById("count-total");
const countActive = document.getElementById("count-active");
const countCompleted = document.getElementById("count-completed");
const countRemaining = document.getElementById("count-remaining");
const progressPercent = document.getElementById("progress-percent");
const ringFill = document.getElementById("ring-fill");

// Length around the progress ring (2 * PI * radius 44)
const RING_LENGTH = 276.46;

/* ---------- 3. STORAGE FUNCTIONS ---------- */

// save(): turn the tasks array into text (JSON) and store it in LocalStorage
function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    // Storage can be full or blocked (e.g. private mode). The app keeps working.
    console.error("Could not save tasks:", error);
  }
}

// Checks that one item from storage really looks like a task
function isValidTask(item) {
  return (
    item !== null &&
    typeof item === "object" &&
    typeof item.id === "number" &&
    typeof item.text === "string" &&
    item.text.trim() !== "" &&
    typeof item.completed === "boolean"
  );
}

// load(): read the text from LocalStorage and turn it back into an array.
// try/catch protects the app if the saved data is corrupted.
function load() {
  try {
    const savedData = localStorage.getItem(STORAGE_KEY);

    // Nothing saved yet (first visit) -> start with an empty list
    if (savedData === null) {
      return [];
    }

    const parsed = JSON.parse(savedData); // throws an error if the text is broken

    // The data must be an array
    if (!Array.isArray(parsed)) {
      throw new Error("Saved data is not an array");
    }

    // Keep only valid tasks and ignore anything strange
    return parsed.filter(isValidTask);
  } catch (error) {
    console.warn("Saved data was corrupted and has been reset:", error);
    try {
      localStorage.removeItem(STORAGE_KEY); // remove the bad data
    } catch (removeError) {
      /* nothing else we can do */
    }
    return [];
  }
}

/* ---------- 4. TASK FUNCTIONS ---------- */

// Shows or clears the red error text under the input
function showError(message) {
  errorMessage.textContent = message;
  taskInput.classList.toggle("invalid", message !== "");
}

// addTask(): read the input, validate it, add it to the array
function addTask() {
  const text = taskInput.value.trim(); // trim() removes spaces at both ends

  // Prevent empty tasks
  if (text === "") {
    showError("Please type a task before adding it.");
    taskInput.focus();
    return;
  }

  showError("");

  // Create a unique id (the current time in milliseconds)
  let id = Date.now();
  while (tasks.some((task) => task.id === id)) {
    id++; // if two tasks are added in the same millisecond, make it unique
  }

  // unshift() puts the new task at the START of the array (top of the list)
  tasks.unshift({ id: id, text: text, completed: false });
  newTaskId = id;

  taskInput.value = "";
  taskInput.focus();

  save();
  render();
}

// toggleTask(): switch a task between completed and not completed
function toggleTask(id) {
  const task = tasks.find((item) => item.id === id);
  if (task) {
    task.completed = !task.completed;
    save();
    render();
  }
}

// deleteTask(): remove one task by its id
function deleteTask(id) {
  // filter() keeps every task EXCEPT the one with this id
  tasks = tasks.filter((task) => task.id !== id);
  save();
  render();
}

// clearCompleted(): remove all finished tasks at once
function clearCompleted() {
  tasks = tasks.filter((task) => !task.completed);
  save();
  render();
}

// setFilter(): change which tasks are shown
function setFilter(filter) {
  currentFilter = filter;
  render();
}

// Returns only the tasks that match the current filter
function getVisibleTasks() {
  if (currentFilter === "active") {
    return tasks.filter((task) => !task.completed);
  }
  if (currentFilter === "completed") {
    return tasks.filter((task) => task.completed);
  }
  return tasks; // "all"
}

/* ---------- 5. RENDER ---------- */

// Builds one task card (<li>) using document.createElement
function createTaskElement(task) {
  const li = document.createElement("li");
  li.className = "task-card";
  li.dataset.id = task.id; // stored as data-id="..." so we can find it later

  if (task.completed) {
    li.classList.add("completed");
  }
  if (task.id === newTaskId) {
    li.classList.add("is-new");
  }

  // Checkbox
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "task-check";
  checkbox.checked = task.completed;
  checkbox.setAttribute("aria-label", "Mark task as completed");

  // Task text - textContent is safe: it can never run HTML or scripts
  const span = document.createElement("span");
  span.className = "task-text";
  span.textContent = task.text;

  // Delete button with a small trash icon
  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "delete-btn";
  deleteBtn.setAttribute("aria-label", "Delete task");
  deleteBtn.innerHTML =
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<polyline points="3 6 5 6 21 6"></polyline>' +
    '<path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>' +
    '<path d="M10 11v6M14 11v6"></path>' +
    '<path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>' +
    "</svg>"; // fixed icon markup written by us, NOT user text

  li.append(checkbox, span, deleteBtn);
  return li;
}

// Friendly messages for the empty state, one for each filter
function updateEmptyState(visibleCount) {
  if (visibleCount > 0) {
    emptyState.hidden = true;
    return;
  }

  emptyState.hidden = false;

  if (currentFilter === "active") {
    emptyTitle.textContent = "Nothing left to do";
    emptyText.textContent = "You are all caught up. Add a new task whenever you are ready.";
  } else if (currentFilter === "completed") {
    emptyTitle.textContent = "No completed tasks yet";
    emptyText.textContent = "Tasks you finish will show up here.";
  } else {
    emptyTitle.textContent = "No tasks yet";
    emptyText.textContent = "Add your first task above to get started.";
  }
}

// render(): redraw the whole screen from the tasks array
function render() {
  // 1) Rebuild the task list
  const visibleTasks = getVisibleTasks();
  taskList.innerHTML = ""; // clear the list (no user text is involved here)
  visibleTasks.forEach((task) => {
    taskList.appendChild(createTaskElement(task));
  });
  newTaskId = null; // the entrance animation should only play once

  // 2) Calculate the counts
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed).length;
  const active = total - completed;
  const remaining = active; // tasks still waiting to be finished
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  // 3) Show the counts
  countTotal.textContent = total;
  countActive.textContent = active;
  countCompleted.textContent = completed;
  countRemaining.textContent = remaining;
  footerText.textContent = remaining + (remaining === 1 ? " task remaining" : " tasks remaining");

  // 4) Progress ring
  progressPercent.textContent = percent + "%";
  ringFill.style.strokeDashoffset = RING_LENGTH * (1 - percent / 100);

  // 5) Highlight the selected filter button
  filtersBox.querySelectorAll(".filter-btn").forEach((button) => {
    const isSelected = button.dataset.filter === currentFilter;
    button.classList.toggle("active", isSelected);
    button.setAttribute("aria-pressed", isSelected);
  });

  // 6) Disable "Clear completed" when there is nothing to clear
  clearBtn.disabled = completed === 0;

  // 7) Empty state
  updateEmptyState(visibleTasks.length);
}

/* ---------- 6. EVENT LISTENERS ---------- */

// Add button click
addBtn.addEventListener("click", addTask);

// Enter key inside the input
taskInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    addTask();
  }
});

// Hide the error as soon as the user starts typing again
taskInput.addEventListener("input", () => {
  if (errorMessage.textContent !== "") {
    showError("");
  }
});

// EVENT DELEGATION: one listener on the <ul> handles every task,
// even tasks that are created later. We check what was clicked.
taskList.addEventListener("click", (event) => {
  const deleteButton = event.target.closest(".delete-btn");
  if (deleteButton) {
    const card = deleteButton.closest(".task-card");
    deleteTask(Number(card.dataset.id));
  }
});

taskList.addEventListener("change", (event) => {
  if (event.target.classList.contains("task-check")) {
    const card = event.target.closest(".task-card");
    toggleTask(Number(card.dataset.id));
  }
});

// Event delegation again: one listener for all three filter buttons
filtersBox.addEventListener("click", (event) => {
  const button = event.target.closest(".filter-btn");
  if (button) {
    setFilter(button.dataset.filter);
  }
});

// Clear completed button
clearBtn.addEventListener("click", clearCompleted);

/* ---------- 7. START THE APP ---------- */

function init() {
  // Show today's date in the header
  todayDate.textContent = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  tasks = load(); // restore saved tasks after a refresh
  render();       // draw them on the page
}

init();
