import React, { useState, useEffect, useCallback } from "react";
import { getTasksEndpoint, getAuthHeaders } from "./config";

interface TaskItem {
  id: number;
  title: string;
  description: string | null;
  completed: boolean;
  priority: string;
  tags: string[];
  due_date: string | null;
  created_at: string;
  updated_at: string;
  user_id: string;
  recurrence_freq: string | null;
}

interface TaskListApiResponse {
  tasks: TaskItem[];
  total_count: number;
  filtered_count: number;
}

interface TaskPanelProps {
  darkMode: boolean;
}

const PRIORITY_COLORS: Record<string, string> = {
  high: "#ef4444",
  normal: "#6366f1",
  low: "#94a3b8",
};

const PRIORITY_LABELS: Record<string, string> = {
  high: "HIGH",
  normal: "MED",
  low: "LOW",
};

export default function TaskPanel({ darkMode: dark }: TaskPanelProps) {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [filteredCount, setFilteredCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "completed">("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("");
  const [tagFilter, setTagFilter] = useState("");
  const [sortBy, setSortBy] = useState("created");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  const border = dark ? "rgba(255,255,255,0.08)" : "rgba(99,102,241,0.15)";
  const text = dark ? "#e8eaf6" : "#1a1a2e";
  const muted = dark ? "#7b7fa8" : "#8890b5";
  const glassBg = dark ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.7)";
  const inputBg = dark ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.9)";
  const accent = "#6366f1";

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (priorityFilter) params.set("priority", priorityFilter);
      if (search.trim()) params.set("search", search.trim());
      if (tagFilter.trim()) {
        tagFilter.split(",").map(t => t.trim()).filter(Boolean).forEach(t => params.append("tags", t));
      }
      params.set("sort", sortBy);
      params.set("order", sortOrder);

      const res = await fetch(`${getTasksEndpoint()}?${params}`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error(`Error ${res.status}`);
      const data: TaskListApiResponse = await res.json();
      setTasks(data.tasks);
      setTotalCount(data.total_count);
      setFilteredCount(data.filtered_count);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tasks");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter, tagFilter, sortBy, sortOrder]);

  useEffect(() => {
    const timer = setTimeout(fetchTasks, 300);
    return () => clearTimeout(timer);
  }, [fetchTasks]);

  const toggleComplete = async (task: TaskItem) => {
    try {
      const res = await fetch(`${getTasksEndpoint()}/${task.id}/toggle`, {
        method: "PATCH",
        headers: getAuthHeaders(),
        body: JSON.stringify({ completed: !task.completed }),
      });
      if (res.ok) fetchTasks();
    } catch { /* ignore */ }
  };

  const selectStyle: React.CSSProperties = {
    padding: "7px 10px",
    borderRadius: "8px",
    border: `1px solid ${border}`,
    background: inputBg,
    color: text,
    fontSize: "12px",
    fontFamily: "'Inter', sans-serif",
    outline: "none",
    cursor: "pointer",
    minWidth: 0,
  };

  return (
    <div style={{
      display: "flex", flexDirection: "column", height: "100%",
      background: glassBg,
      backdropFilter: "blur(20px)",
      borderLeft: `1px solid ${border}`,
    }}>
      {/* Header */}
      <div style={{
        padding: "14px 16px",
        borderBottom: `1px solid ${border}`,
        display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <div style={{ fontSize: "14px", fontWeight: 700, color: text }}>
          Tasks
          <span style={{ fontSize: "11px", fontWeight: 400, color: muted, marginLeft: "8px" }}>
            {filteredCount}/{totalCount}
          </span>
        </div>
        <button onClick={fetchTasks} style={{
          background: "none", border: "none", color: accent, cursor: "pointer",
          fontSize: "13px", fontWeight: 600,
        }}>Refresh</button>
      </div>

      {/* Filters */}
      <div style={{ padding: "10px 16px", display: "flex", flexDirection: "column", gap: "8px", borderBottom: `1px solid ${border}` }}>
        {/* Search */}
        <input
          type="text"
          placeholder="Search tasks..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{
            width: "100%", padding: "8px 12px", borderRadius: "8px",
            border: `1px solid ${border}`, background: inputBg,
            color: text, fontSize: "13px", fontFamily: "'Inter', sans-serif",
            outline: "none",
          }}
        />
        {/* Filter row */}
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as "all"|"pending"|"completed")} style={selectStyle}>
            <option value="all">All</option>
            <option value="pending">Pending</option>
            <option value="completed">Done</option>
          </select>
          <select value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)} style={selectStyle}>
            <option value="">Any Priority</option>
            <option value="high">High</option>
            <option value="normal">Normal</option>
            <option value="low">Low</option>
          </select>
          <select value={sortBy} onChange={e => setSortBy(e.target.value)} style={selectStyle}>
            <option value="created">Created</option>
            <option value="priority">Priority</option>
            <option value="due_date">Due Date</option>
            <option value="title">Title</option>
          </select>
          <button onClick={() => setSortOrder(o => o === "asc" ? "desc" : "asc")} style={{
            ...selectStyle, cursor: "pointer", fontWeight: 600, minWidth: "32px", textAlign: "center",
          }}>
            {sortOrder === "asc" ? "↑" : "↓"}
          </button>
        </div>
        {/* Tag filter */}
        <input
          type="text"
          placeholder="Filter by tags (comma-separated)..."
          value={tagFilter}
          onChange={e => setTagFilter(e.target.value)}
          style={{
            width: "100%", padding: "7px 12px", borderRadius: "8px",
            border: `1px solid ${border}`, background: inputBg,
            color: text, fontSize: "12px", fontFamily: "'Inter', sans-serif",
            outline: "none",
          }}
        />
      </div>

      {/* Task list */}
      <div style={{ flex: 1, overflowY: "auto", padding: "8px 12px" }}>
        {loading && <div style={{ textAlign: "center", color: muted, padding: "20px", fontSize: "13px" }}>Loading...</div>}
        {error && <div style={{ color: "#f87171", padding: "12px", fontSize: "13px" }}>Error: {error}</div>}
        {!loading && !error && tasks.length === 0 && (
          <div style={{ textAlign: "center", color: muted, padding: "20px", fontSize: "13px" }}>No tasks found</div>
        )}
        {tasks.map(task => (
          <div key={task.id} style={{
            padding: "10px 12px", marginBottom: "6px",
            borderRadius: "10px",
            background: dark ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.6)",
            border: `1px solid ${border}`,
            opacity: task.completed ? 0.55 : 1,
            transition: "opacity 0.2s",
          }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
              {/* Checkbox */}
              <button onClick={() => toggleComplete(task)} style={{
                width: "18px", height: "18px", borderRadius: "5px", flexShrink: 0,
                border: `2px solid ${task.completed ? "#22c55e" : border}`,
                background: task.completed ? "#22c55e" : "transparent",
                cursor: "pointer", marginTop: "2px",
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "#fff", fontSize: "11px", fontWeight: 700,
              }}>
                {task.completed ? "✓" : ""}
              </button>
              <div style={{ flex: 1, minWidth: 0 }}>
                {/* Title row */}
                <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                  <span style={{
                    fontSize: "13px", fontWeight: 600, color: text,
                    textDecoration: task.completed ? "line-through" : "none",
                    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                  }}>
                    #{task.id} {task.title}
                  </span>
                  {/* Priority badge */}
                  <span style={{
                    fontSize: "9px", fontWeight: 700, padding: "1px 6px",
                    borderRadius: "4px", letterSpacing: "0.5px",
                    background: `${PRIORITY_COLORS[task.priority]}20`,
                    color: PRIORITY_COLORS[task.priority],
                    border: `1px solid ${PRIORITY_COLORS[task.priority]}40`,
                  }}>
                    {PRIORITY_LABELS[task.priority] || task.priority}
                  </span>
                  {task.recurrence_freq && (
                    <span style={{
                      fontSize: "9px", fontWeight: 600, padding: "1px 5px",
                      borderRadius: "4px", color: "#8b5cf6",
                      background: "rgba(139,92,246,0.12)",
                      border: "1px solid rgba(139,92,246,0.3)",
                    }}>↻ {task.recurrence_freq}</span>
                  )}
                </div>
                {/* Tags */}
                {task.tags.length > 0 && (
                  <div style={{ display: "flex", gap: "4px", flexWrap: "wrap", marginTop: "4px" }}>
                    {task.tags.map(tag => (
                      <span key={tag} onClick={() => setTagFilter(tag)} style={{
                        fontSize: "10px", padding: "1px 7px", borderRadius: "10px",
                        background: dark ? "rgba(99,102,241,0.15)" : "rgba(99,102,241,0.1)",
                        color: accent, cursor: "pointer", fontWeight: 500,
                        border: `1px solid rgba(99,102,241,0.2)`,
                      }}>#{tag}</span>
                    ))}
                  </div>
                )}
                {/* Due date */}
                {task.due_date && (
                  <div style={{ fontSize: "10px", color: muted, marginTop: "3px" }}>
                    Due: {new Date(task.due_date).toLocaleDateString()}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
