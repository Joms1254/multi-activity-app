'use client';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { useEffect, useState, useRef, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

// --- Interface (Updated) ---
interface Photo {
  id: number;
  name: string; // The original file name
  url: string; // The public URL for <img src>
  path: string; // The storage path for deletion (e.g., 'user_id/123_name.png')
  uploaded_at: string;
}

export default function PhotoDrive() {
  const { user } = useAuth();
  const router = useRouter();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'uploaded_at'>('uploaded_at');
  
  // --- Loading States ---
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  
  // --- Ref for clearing file input ---
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) {
      router.push('/');
    } else {
      fetchPhotos();
    }

  }, [user, sortBy]); 

  const fetchPhotos = async (e?: FormEvent) => {
    e?.preventDefault(); 
    if (!user) return;
    setLoading(true);

    try {
      let query = supabase
        .from('photos')
        .select('*')
        .eq('user_id', user.id);

      if (search) {
        query = query.ilike('name', `%${search}%`); 
      }

      query = query.order(sortBy, { ascending: sortBy === 'name' });

      const { data, error } = await query;
      if (error) throw error;
      setPhotos(data || []);
    } catch (error: any) {
      console.error('Error fetching photos:', error);
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  const uploadPhoto = async (file: File) => {
    if (!user || !file) return;

    setUploading(true);
    try {
   
      const filePath = `${user.id}/${Date.now()}_${file.name}`;

      // Upload to Storage
      const { data: storageData, error: storageError } =
        await supabase.storage.from('photos').upload(filePath, file);

      if (storageError) throw storageError;

      // Get Public URL
      const { data: urlData } = supabase.storage
        .from('photos')
        .getPublicUrl(storageData.path);

      // Insert into Database (including the path)
      const { error: dbError } = await supabase.from('photos').insert({
        user_id: user.id,
        name: file.name, 
        url: urlData.publicUrl, 
        path: storageData.path, 
      });

      if (dbError) throw dbError;

      await fetchPhotos();
    } catch (error: any) {
      console.error('Error uploading photo:', error);
      alert(error.message);
    } finally {
      setUploading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const deletePhoto = async (photo: Photo) => {
    if (!user || !confirm(`Are you sure you want to delete "${photo.name}"?`)) return;

    try {
    
      const { error: storageError } = await supabase.storage
        .from('photos')
        .remove([photo.path]);

      if (storageError) {
       
        console.warn(`Could not delete file from storage: ${storageError.message}`);
      }

      //Delete from Database
      const { error: dbError } = await supabase
        .from('photos')
        .delete()
        .eq('id', photo.id);

      if (dbError) throw dbError;

      //Update UI
      setPhotos(photos.filter((p) => p.id !== photo.id));
    } catch (error: any) {
      console.error('Error deleting photo:', error);
      alert(error.message);
      await fetchPhotos(); 
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-8">
      <div className="max-w-6xl mx-auto">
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
            Activity 2: Google Drive Lite
          </h1>
        </header>


        <form
          onSubmit={fetchPhotos}
          className="bg-white p-4 rounded-lg shadow-md mb-8 flex flex-col sm:flex-row items-center gap-4"
        >
   
          <label className="relative cursor-pointer bg-indigo-600 text-white px-4 py-2 rounded-md font-semibold hover:bg-indigo-700 transition-colors">
            {uploading ? 'Uploading...' : 'Upload Photo'}
            <input
              type="file"
              accept="image/*"
              className="absolute left-0 top-0 w-full h-full opacity-0 cursor-pointer"
              onChange={(e) => e.target.files && uploadPhoto(e.target.files[0])}
              disabled={uploading}
              ref={fileInputRef}
            />
          </label>

          <div className="grow flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
            <input
              type="search"
              placeholder="Search by name"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="grow p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="uploaded_at">Sort by Date</option>
              <option value="name">Sort by Name</option>
            </select>
          </div>
          <button
            type="submit"
            className="w-full sm:w-auto bg-gray-700 text-white px-4 py-2 rounded-md font-semibold hover:bg-gray-800 transition-colors"
          >
            Search
          </button>
        </form>


        {loading && (
          <p className="text-center text-gray-500">Loading photos...</p>
        )}

        {!loading && photos.length === 0 && (
          <p className="text-center text-gray-500">
            No photos found. Upload your first one!
          </p>
        )}

        {!loading && photos.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {photos.map((photo) => (
              <div
                key={photo.id}
                className="bg-white rounded-lg shadow-lg overflow-hidden group transition-all"
              >
                <a
                  href={photo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                >
                  <img
                    src={photo.url}
                    alt={photo.name}
                    className="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </a>
                <div className="p-4">
                  <p
                    className="font-medium text-gray-800 truncate"
                    title={photo.name}
                  >
                    {photo.name}
                  </p>
                  <p className="text-sm text-gray-500">
                    Uploaded: {new Date(photo.uploaded_at).toLocaleDateString()}
                  </p>
                  <button
                    onClick={() => deletePhoto(photo)}
                    className="w-full mt-3 px-3 py-1 text-sm font-medium text-red-700 bg-red-100 rounded-md hover:bg-red-200 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}