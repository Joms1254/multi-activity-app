'use client';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface Todo {
  id: number;
  task: string;
  completed: boolean;
}

export default function TodoList() {
  const { user } = useAuth();
  const router = useRouter();
  const [todos, setTodos] = useState<Todo[]>([]);
  const [task, setTask] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      router.push('/');
    } else {
      fetchTodos();
    }

  }, [user]);

  const fetchTodos = async () => {
    if (!user) return;
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('todos')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTodos(data || []);
    } catch (error: any) {
      console.error('Error fetching todos:', error);
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  const addTodo = async (e: React.FormEvent) => {
    e.preventDefault(); 
    if (!user || task.trim() === '') return;

    try {
      const { error } = await supabase
        .from('todos')
        .insert({ user_id: user.id, task: task.trim() });

      if (error) throw error;
      setTask(''); // Clear input field
      await fetchTodos(); // Refresh the list
    } catch (error: any) {
      console.error('Error adding todo:', error);
      alert(error.message);
    }
  };

  const toggleComplete = async (id: number, completed: boolean) => {
    try {
      const { error } = await supabase
        .from('todos')
        .update({ completed: !completed })
        .eq('id', id);

      if (error) throw error;

      setTodos(
        todos.map((todo) =>
          todo.id === id ? { ...todo, completed: !completed } : todo
        )
      );
    } catch (error: any) {
      console.error('Error updating todo:', error);
      alert(error.message);
      await fetchTodos(); // Re-fetch to ensure sync if local update fails
    }
  };

  const deleteTodo = async (id: number) => {
    if (confirm('Are you sure you want to delete this task?')) {
      try {
        const { error } = await supabase.from('todos').delete().eq('id', id);
        if (error) throw error;
        setTodos(todos.filter((todo) => todo.id !== id));
      } catch (error: any) {
        console.error('Error deleting todo:', error);
        alert(error.message);
        await fetchTodos(); // Re-fetch to ensure sync
      }
    }
  };

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-8">
      <div className="max-w-2xl mx-auto">
        <nav className="mb-4">
          <Link
            href="/"
            className="text-indigo-600 hover:text-indigo-800 transition-colors"
          >
            &larr; Back to Dashboard
          </Link>
        </nav>

        <header className="mb-6">
          <h1 className="text-3xl font-bold text-gray-800">
            Activity 1: Todo List
          </h1>
        </header>

        {/* --- Todo Form --- */}
        <form
          onSubmit={addTodo}
          className="flex flex-col sm:flex-row gap-2 mb-6"
        >
          <input
            type="text"
            value={task}
            onChange={(e) => setTask(e.target.value)}
            placeholder="e.g., Finish project proposal"
            className="grow p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            className="bg-indigo-600 text-white p-3 rounded-md font-semibold hover:bg-indigo-700 transition-colors disabled:bg-gray-400"
            disabled={task.trim() === ''}
          >
            Add Task
          </button>
        </form>

        {/* --- Todo List --- */}
        <div className="bg-white rounded-lg shadow-lg">
          {loading && (
            <p className="p-6 text-center text-gray-500">Loading tasks...</p>
          )}

          {!loading && todos.length === 0 && (
            <p className="p-6 text-center text-gray-500">
              No tasks yet. Add your first one!
            </p>
          )}

          {!loading && todos.length > 0 && (
            <ul className="divide-y divide-gray-200">
              {todos.map((todo) => (
                <li
                  key={todo.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div
                    className="grow flex items-center cursor-pointer"
                    onClick={() => toggleComplete(todo.id, todo.completed)}
                  >
                    <input
                      type="checkbox"
                      checked={todo.completed}
                      readOnly
                      className="h-5 w-5 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500 cursor-pointer"
                    />
                    <span
                      className={`ml-3 text-lg ${
                        todo.completed
                          ? 'text-gray-400 line-through'
                          : 'text-gray-800'
                      } transition-colors`}
                    >
                      {todo.task}
                    </span>
                  </div>

                  <div className="shrink-0 flex gap-2 justify-end">
                    <button
                      onClick={() => toggleComplete(todo.id, todo.completed)}
                      className="px-3 py-1 text-sm font-medium text-green-700 bg-green-100 rounded-md hover:bg-green-200 transition-colors"
                    >
                      {todo.completed ? 'Undo' : 'Complete'}
                    </button>
                    <button
                      onClick={() => deleteTodo(todo.id)}
                      className="px-3 py-1 text-sm font-medium text-red-700 bg-red-100 rounded-md hover:bg-red-200 transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};