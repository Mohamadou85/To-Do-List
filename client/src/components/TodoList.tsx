import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';

interface Todo {
  id: number;
  title: string;
  completed: boolean;
  dueAt?: string | null;
}

type FilterMode = 'all' | 'active' | 'completed';

const TodoList = () => {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [filter, setFilter] = useState<FilterMode>('all');
  const [title, setTitle] = useState('');
  const { token, logout } = useAuth();

  useEffect(() => {
    if (token) fetchTodos();
  }, [token]);

  useEffect(() => {
    const timers = todos
      .filter((todo) => todo.dueAt && !todo.completed)
      .map((todo) => {
        const dueTime = new Date(todo.dueAt).getTime();
        const now = Date.now();
        const ms = dueTime - now;
        if (ms > 0) {
          return window.setTimeout(() => {
            alert(`Reminder: "${todo.title}" is due now!`);
          }, ms);
        }
        return null;
      })
      .filter((id): id is number => id !== null);

    return () => timers.forEach((id) => clearTimeout(id));
  }, [todos]);

  const fetchTodos = async () => {
    try {
      const res = await axios.get('/api/todos');
      setTodos(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const [dueAt, setDueAt] = useState('');

  const addTodo = async () => {
    if (!title.trim()) {
      alert('Task title cannot be empty.');
      return;
    }
    try {
      const payload = {
        title: title.trim(),
        completed: false,
        dueAt: dueAt ? new Date(dueAt).toISOString() : null,
      };
      const res = await axios.post('/api/todos', payload);
      setTodos([...todos, res.data]);
      setTitle('');
      setDueAt('');
    } catch (err: any) {
      const message = err?.response?.data?.error || err.message || 'Failed to add todo';
      console.error('addTodo error', err);
      alert(`Unable to add todo: ${message}`);
    }
  };

  const toggleTodo = async (id: number) => {
    const todo = todos.find(t => t.id === id);
    if (todo) {
      try {
        await axios.put(`/api/todos/${id}`, { completed: !todo.completed, dueAt: todo.dueAt });
        setTodos(todos.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
      } catch (err) {
        console.error(err);
      }
    }
  };

  const deleteTodo = async (id: number) => {
    try {
      await axios.delete(`/api/todos/${id}`);
      setTodos(todos.filter(t => t.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <div className="max-w-md mx-auto bg-white p-6 rounded shadow-md">
        <h1 className="text-2xl mb-4">To-Do List</h1>
        <button onClick={logout} className="mb-4 bg-red-500 text-white p-2 rounded">Logout</button>
        <div className="flex mb-4 gap-2">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add a new todo"
            className="flex-1 p-2 border rounded"
          />
          <input
            type="datetime-local"
            value={dueAt}
            onChange={(e) => setDueAt(e.target.value)}
            className="p-2 border rounded"
          />
          <button onClick={addTodo} className="bg-blue-500 text-white p-2 rounded">Add</button>
        </div>

        <div className="mb-4 flex gap-2">
          <button onClick={() => setFilter('all')} className={`px-3 py-1 rounded ${filter === 'all' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>
            All
          </button>
          <button onClick={() => setFilter('active')} className={`px-3 py-1 rounded ${filter === 'active' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>
            Active
          </button>
          <button onClick={() => setFilter('completed')} className={`px-3 py-1 rounded ${filter === 'completed' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>
            Completed
          </button>
        </div>

        <ul>
          {todos
            .filter((todo) =>
              filter === 'all' ? true : filter === 'active' ? !todo.completed : todo.completed
            )
            .map(todo => (
            <li key={todo.id} className="flex items-center justify-between mb-2 p-2 border rounded">
              <div className="flex items-start gap-2 flex-1">
                <input
                  type="checkbox"
                  checked={todo.completed}
                  onChange={() => toggleTodo(todo.id)}
                />
                <div>
                  <span className={`block ${todo.completed ? 'line-through text-gray-500' : ''}`}>
                    {todo.title}
                  </span>
                  {todo.dueAt && (
                    <small className="text-xs text-gray-400">
                      Due: {new Date(todo.dueAt).toLocaleString()}
                    </small>
                  )}
                </div>
              </div>
              <button onClick={() => deleteTodo(todo.id)} className="bg-red-500 text-white p-1 rounded ml-2">Delete</button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default TodoList;