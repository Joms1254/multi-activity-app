'use client';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { useState } from 'react';
import Link from 'next/link';

export default function Home() {
  const { user, signOut } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        alert('Check your email for the confirmation link!');
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      }
    } catch (error: any) {
      alert(error.message);
    }
  };

  const deleteAccount = async () => {
    if (!user) return;
    
    if (confirm('Are you sure you want to delete your account and all associated data? This action cannot be undone.')) {
        try {
            // This is a simplified deletion. 
            // In production, you should use a Supabase Edge Function 
            // to delete the user and cascade-delete their data securely.
            await supabase.from('todos').delete().eq('user_id', user.id);
            await supabase.from('photos').delete().eq('user_id', user.id);
            await supabase.from('foods').delete().eq('user_id', user.id);
            await supabase.from('reviews').delete().eq('user_id', user.id);
            await supabase.from('pokemon_reviews').delete().eq('user_id', user.id);
            await supabase.from('notes').delete().eq('user_id', user.id);
            
            // Example of deleting from storage (ensure policies are set)
            // This is a placeholder, you'd need to list files first
            // await supabase.storage.from('photos').remove([`user_folder/${user.id}`]); 

            // Sign out *after* data deletion
            await signOut();
            alert('Account deleted successfully.');
        } catch (error: any) {
            console.error('Error deleting account:', error);
            alert(`Error deleting account: ${error.message}`);
        }
    }
  };

  // --- Logged-out View: Sign In / Sign Up Form ---
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
        <div className="bg-white p-8 rounded-lg shadow-xl w-full max-w-sm">
          <h1 className="text-2xl font-bold mb-6 text-center text-gray-800">
            {isSignUp ? 'Create Your Account' : 'Welcome Back'}
          </h1>
          <form onSubmit={handleAuth} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full mt-1 p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full mt-1 p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-indigo-600 text-white p-3 rounded-md font-semibold hover:bg-indigo-700 transition-colors"
            >
              {isSignUp ? 'Sign Up' : 'Sign In'}
            </button>
          </form>
          <button
            onClick={() => setIsSignUp(!isSignUp)}
            className="w-full text-center mt-4 text-sm text-gray-600 hover:text-indigo-500"
          >
            {isSignUp
              ? 'Already have an account? Sign In'
              : "Don't have an account? Sign Up"}
          </button>
        </div>
      </div>
    );
  }

  // --- Logged-in View: Dashboard ---
  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-5xl mx-auto">
        <header className="flex flex-col sm:flex-row justify-between sm:items-center mb-8 pb-4 border-b border-gray-200">
          <h1 className="text-3xl font-bold text-gray-800 mb-4 sm:mb-0">
            Welcome, <span className="font-normal truncate">{user.email}</span>
          </h1>
          <div className="flex space-x-3">
            <button
              onClick={signOut}
              className="bg-gray-200 text-gray-700 px-4 py-2 rounded-md font-medium hover:bg-gray-300 transition-colors"
            >
              Logout
            </button>
            <button
              onClick={deleteAccount}
              className="bg-red-600 text-white px-4 py-2 rounded-md font-medium hover:bg-red-700 transition-colors"
            >
              Delete Account
            </button>
          </div>
        </header>

        <main>
          <h2 className="text-2xl font-semibold text-gray-700 mb-6">
            Your Activities
          </h2>
          <nav className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { href: '/activity1', title: 'Todo List' },
              { href: '/activity2', title: 'Google Drive Lite' },
              { href: '/activity3', title: 'Food Review' },
              { href: '/activity4', title: 'Pokemon Review' },
              { href: '/activity5', title: 'Markdown Notes' },
            ].map((link, index) => (
              <Link
                key={link.href}
                href={link.href}
                className="block p-6 bg-white rounded-lg shadow-md hover:shadow-lg hover:scale-105 hover:bg-indigo-50 transition-all duration-200"
              >
                <span className="text-lg font-medium text-indigo-700">
                  Activity {index + 1}: {link.title}
                </span>
                <p className="text-sm text-gray-500 mt-1">
                  Access the {link.title.toLowerCase()} application.
                </p>
              </Link>
            ))}
          </nav>
        </main>
      </div>
    </div>
  );
};