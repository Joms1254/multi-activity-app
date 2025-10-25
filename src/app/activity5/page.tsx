'use client';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { useEffect, useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';

interface Note {
  id: number;
  title: string;
  content: string;
  created_at: string;
}

export default function MarkdownNotes() {
  const { user } = useAuth();
  const router = useRouter();
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);


  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');


  useEffect(() => {
    if (!user) {
      router.push('/');
    } else {
      fetchNotes();
    }

  }, [user]);

  const fetchNotes = async () => {
    if (!user) return;
    setLoading(false);
    try {
      const { data, error } = await supabase
        .from('notes')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setNotes(data || []);
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
  };

  // CRUD Handlers

  const handleSelectNote = (note: Note) => {
    setSelectedNote(note);
    setTitle(note.title);
    setContent(note.content);
  };

  const handleNewNote = () => {
    setSelectedNote(null);
    setTitle('');
    setContent('');
  };

  const handleSaveNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim()) {
      return alert('Please enter a title.');
    }

    try {
      if (selectedNote) {
        // Update existing note
        const { data, error } = await supabase
          .from('notes')
          .update({ title, content })
          .eq('id', selectedNote.id)
          .select()
          .single(); 

        if (error) throw error;
        setSelectedNote(data);
      } else {
        // Create new note
        const { data, error } = await supabase
          .from('notes')
          .insert({ user_id: user.id, title, content })
          .select()
          .single();

        if (error) throw error;
        setSelectedNote(data);
      }
      await fetchNotes();
    } catch (error: any) {
      console.error('Error saving note:', error);
      alert(error.message);
    }
  };

  const handleDeleteNote = async () => {
    if (!selectedNote) return;

    if (confirm(`Are you sure you want to delete "${selectedNote.title}"?`)) {
      try {
        const { error } = await supabase
          .from('notes')
          .delete()
          .eq('id', selectedNote.id);

        if (error) throw error;
        handleNewNote(); 
        await fetchNotes(); 
      } catch (error: any) {
        console.error('Error deleting note:', error);
        alert(error.message);
      }
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto">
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
            Activity 5: Markdown Notes
          </h1>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 h-[75vh]">
     
          <div className="md:col-span-1 bg-white p-4 rounded-lg shadow-lg flex flex-col">
            <button
              onClick={handleNewNote}
              className="w-full bg-indigo-600 text-white p-3 rounded-md font-semibold hover:bg-indigo-700 transition-colors mb-4"
            >
              + New Note
            </button>
            <h2 className="text-xl font-semibold text-gray-700 mb-2">
              Your Notes
            </h2>
            {loading && <p className="text-gray-500">Loading...</p>}
            {!loading && notes.length === 0 && (
              <p className="text-gray-500">No notes yet.</p>
            )}
            <ul className="grow space-y-2 overflow-y-auto pr-2">
              {notes.map((note) => (
                <li
                  key={note.id}
                  onClick={() => handleSelectNote(note)}
                  className={`p-3 rounded-md cursor-pointer transition-colors ${
                    selectedNote?.id === note.id
                      ? 'bg-indigo-100 text-indigo-700'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <h3 className="font-medium truncate">{note.title}</h3>
                  <p className="text-sm text-gray-500 truncate">
                    {note.content.substring(0, 30)}...
                  </p>
                </li>
              ))}
            </ul>
          </div>

     
          <form
            onSubmit={handleSaveNote}
            className="md:col-span-3 bg-white rounded-lg shadow-lg flex flex-col"
          >
    
            <div className="p-4 border-b border-gray-200 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Note Title"
                required
                className="w-full text-2xl font-semibold p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <div className="shrink-0 flex gap-3">
                <button
                  type="submit"
                  className="bg-green-600 text-white px-5 py-2 rounded-md font-semibold hover:bg-green-700 transition-colors"
                >
                  Save Note
                </button>
                {selectedNote && (
                  <button
                    type="button"
                    onClick={handleDeleteNote}
                    className="bg-red-600 text-white px-4 py-2 rounded-md font-medium hover:bg-red-700 transition-colors"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>


            <div className="grid grid-cols-1 lg:grid-cols-2 gap-px grow overflow-hidden bg-gray-200">
        
              <div className="bg-white h-full flex flex-col">
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Start writing your markdown here..."
                  className="w-full h-full p-4 text-gray-700 font-mono resize-none focus:outline-none grow"
                  style={{ minHeight: '50vh' }}
                />
              </div>
   
              <div className="bg-white h-full overflow-y-auto">
                <article className="prose prose-indigo max-w-none p-4">
                  <ReactMarkdown>{content}</ReactMarkdown>
                </article>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};