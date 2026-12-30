import { useState, useEffect, useMemo } from "react";

import Navbar from "./components/Navbar";
import TaskForm from "./components/TaskForm";
import TaskList from "./components/TaskList";
import FilterButtons from "./components/FilterButtons";

import "./App.css";

function App() {
  // Load tasks from localStorage
  const [tasks, setTasks] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("tasks")) || [];
    } catch {
      return [];
    }
  });

  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [darkMode, setDarkMode] = useState(false);

  // Save tasks whenever they change
  useEffect(() => {
    localStorage.setItem("tasks", JSON.stringify(tasks));
  }, [tasks]);

  // Add task
  const addTask = (newTask) => {
    setTasks((prev) => [...prev, newTask]);
  };

  // Delete task
  const deleteTask = (id) => {
    setTasks((prev) => prev.filter((task) => task.id !== id));
  };

  // Complete or uncomplete task
  const toggleTask = (id) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task,
      ),
    );
  };

  // Edit task
  const editTask = (id, newTitle) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, title: newTitle } : task,
      ),
    );
  };

  // Task statistics
  const totalTasks = tasks.length;

  const completedTasks = tasks.filter((task) => task.completed).length;

  const activeTasks = totalTasks - completedTasks;

  // Filter and search tasks using useMemo
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesFilter =
        filter === "All" ||
        (filter === "Active" && !task.completed) ||
        (filter === "Completed" && task.completed);

      const matchesSearch = task.title
        .toLowerCase()
        .includes(search.toLowerCase());

      return matchesFilter && matchesSearch;
    });
  }, [tasks, filter, search]);

  return (
    <div className={`app ${darkMode ? "dark" : ""}`}>
      <Navbar darkMode={darkMode} setDarkMode={setDarkMode} />

      <main className="container">
        <div className="welcome">
          <h1>My Productivity</h1>
          <p>Organize your day and achieve your goals.</p>
        </div>

        {/* Task Statistics */}
        <div className="stats">
          <div className="stat-card">
            <h2>{totalTasks}</h2>
            <p>Total Tasks</p>
          </div>

          <div className="stat-card">
            <h2>{activeTasks}</h2>
            <p>Active Tasks</p>
          </div>

          <div className="stat-card">
            <h2>{completedTasks}</h2>
            <p>Completed Tasks</p>
          </div>
        </div>

        {/* Add Task Section */}
        <section className="section">
          <h2>Add New Task</h2>

          <TaskForm addTask={addTask} />
        </section>

        {/* Task List Section */}
        <section className="section">
          <div className="task-heading">
            <h2>My Tasks</h2>

            <input
              type="text"
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <FilterButtons filter={filter} setFilter={setFilter} />

          <TaskList
            tasks={filteredTasks}
            deleteTask={deleteTask}
            toggleTask={toggleTask}
            editTask={editTask}
          />
        </section>
      </main>

      <footer>Built with React ❤️</footer>
    </div>
  );
}

export default App;
