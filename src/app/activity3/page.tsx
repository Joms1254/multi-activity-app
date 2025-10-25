'use client';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { useEffect, useState, FormEvent, ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

//  Interfaces
interface Review {
  id: number;
  review_text: string;
  created_at: string;
}

interface Food {
  id: number;
  name: string;
  photo_url: string;
  uploaded_at: string;
  reviews: Review[];
}

export default function FoodReview() {
  const { user } = useAuth();
  const router = useRouter();
  const [foods, setFoods] = useState<Food[]>([]);
  const [sortBy, setSortBy] = useState<'name' | 'uploaded_at'>('uploaded_at');
  const [loading, setLoading] = useState(true);

  // State for "Add Food" Form 
  const [newFoodName, setNewFoodName] = useState('');
  const [newFoodFile, setNewFoodFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  //State for Add Review Inputs
  const [reviewInputs, setReviewInputs] = useState<{ [key: number]: string }>(
    {}
  );

  useEffect(() => {
    if (!user) {
      router.push('/');
    } else {
      fetchFoods();
    }

  }, [user, sortBy]);

  const fetchFoods = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('foods')
        .select('*, reviews(*)')
        .eq('user_id', user.id)
        .order(sortBy, { ascending: sortBy === 'name' })
        .order('created_at', { foreignTable: 'reviews', ascending: false }); // Sort reviews by newest

      if (error) throw error;
      setFoods(data || []);
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
  };

  const handleAddFood = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !newFoodFile || !newFoodName.trim()) {
      return alert('Please provide a name and a photo.');
    }

    setUploading(true);
    try {
      // unique file path
      const filePath = `${user.id}/${Date.now()}_${newFoodFile.name}`;

      //  Upload photo
      const { data: storageData, error: storageError } =
        await supabase.storage.from('foods').upload(filePath, newFoodFile);

      if (storageError) throw storageError;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('foods')
        .getPublicUrl(storageData.path);

      // Insert into foods table
      const { error: dbError } = await supabase.from('foods').insert({
        user_id: user.id,
        name: newFoodName.trim(),
        photo_url: urlData.publicUrl,
      });

      if (dbError) throw dbError;

      // Reset form and refetch
      setNewFoodName('');
      setNewFoodFile(null);
      (document.getElementById('foodFile') as HTMLInputElement).value = ''; // Reset file input
      await fetchFoods();
    } catch (error: any) {
      console.error('Error adding food:', error);
      alert(error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleAddReview = async (e: FormEvent, foodId: number) => {
    e.preventDefault();
    const review_text = reviewInputs[foodId]?.trim();
    if (!user || !review_text) return;

    try {
      const { error } = await supabase.from('reviews').insert({
        food_id: foodId,
        user_id: user.id,
        review_text: review_text,
      });

      if (error) throw error;

      // Clear input and refetch
      setReviewInputs((prev) => ({ ...prev, [foodId]: '' }));
      await fetchFoods();
    } catch (error: any) {
      console.error('Error adding review:', error);
      alert(error.message);
    }
  };

  const deleteFood = async (id: number) => {
    if (!user || !confirm('Are you sure you want to delete this food and all its reviews?')) return;

    try {

      const { error } = await supabase.from('foods').delete().eq('id', id);
      if (error) throw error;
      setFoods(foods.filter((f) => f.id !== id));
    } catch (error: any) {
      console.error('Error deleting food:', error);
      alert(error.message);
    }
  };

  if (!user) return null;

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
            Activity 3: Food Review
          </h1>
        </header>

        {/* Food Form */}
        <form
          onSubmit={handleAddFood}
          className="bg-white p-6 rounded-lg shadow-md mb-8 grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          <div>
            <label
              htmlFor="foodName"
              className="block text-sm font-medium text-gray-700"
            >
              Food Name
            </label>
            <input
              id="foodName"
              type="text"
              placeholder="e.g., Supreme Pizza"
              value={newFoodName}
              onChange={(e) => setNewFoodName(e.target.value)}
              className="w-full mt-1 p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label
              htmlFor="foodFile"
              className="block text-sm font-medium text-gray-700"
            >
              Food Photo
            </label>
            <input
              id="foodFile"
              type="file"
              accept="image/*"
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                setNewFoodFile(e.target.files ? e.target.files[0] : null)
              }
              className="w-full mt-1 text-sm text-gray-500
                         file:mr-4 file:py-2 file:px-4
                         file:rounded-md file:border-0
                         file:text-sm file:font-semibold
                         file:bg-indigo-100 file:text-indigo-700
                         hover:file:bg-indigo-200"
            />
          </div>
          <button
            type="submit"
            disabled={uploading}
            className="md:col-span-1 md:self-end bg-indigo-600 text-white p-2 rounded-md font-semibold hover:bg-indigo-700 transition-colors disabled:bg-gray-400"
          >
            {uploading ? 'Uploading...' : 'Add Food'}
          </button>
        </form>

        {/* Sort Control  */}
        <div className="flex justify-end mb-4">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="uploaded_at">Sort by Date</option>
            <option value="name">Sort by Name</option>
          </select>
        </div>

        {/*Food List*/}
        {loading && (
          <p className="text-center text-gray-500">Loading food entries...</p>
        )}
        {!loading && foods.length === 0 && (
          <p className="text-center text-gray-500">
            No food entries yet. Add your first one!
          </p>
        )}
        {!loading && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {foods.map((food) => (
              <div
                key={food.id}
                className="bg-white rounded-lg shadow-lg overflow-hidden"
              >
                <img
                  src={food.photo_url}
                  alt={food.name}
                  className="w-full h-56 object-cover"
                />
                <div className="p-6">
                  <div className="flex justify-between items-start">
                    <h2 className="text-2xl font-semibold text-gray-800 mb-2">
                      {food.name}
                    </h2>
                    <button
                      onClick={() => deleteFood(food.id)}
                      className="shrink-0 ml-4 px-3 py-1 text-sm font-medium text-red-700 bg-red-100 rounded-md hover:bg-red-200 transition-colors"
                    >
                      Delete
                    </button>
                  </div>

                  <h3 className="text-xl font-medium text-gray-700 mt-4 mb-3 border-b border-gray-200 pb-2">
                    Reviews
                  </h3>

                  {/*List Reviews*/}
                  <div className="space-y-3 max-h-48 overflow-y-auto pr-2">
                    {food.reviews.length === 0 && (
                      <p className="text-sm text-gray-500">No reviews yet.</p>
                    )}
                    {food.reviews.map((review) => (
                      <div
                        key={review.id}
                        className="bg-gray-100 p-3 rounded-md"
                      >
                        <p className="text-gray-700">{review.review_text}</p>
                        <p className="text-xs text-gray-400 mt-1">
                          {new Date(review.created_at).toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/*Add Review Form*/}
                  <form
                    onSubmit={(e) => handleAddReview(e, food.id)}
                    className="mt-4"
                  >
                    <label
                      htmlFor={`review-${food.id}`}
                      className="sr-only"
                    >
                      Add your review
                    </label>
                    <textarea
                      id={`review-${food.id}`}
                      rows={2}
                      placeholder="Add your review..."
                      value={reviewInputs[food.id] || ''}
                      onChange={(e) =>
                        setReviewInputs((prev) => ({
                          ...prev,
                          [food.id]: e.target.value,
                        }))
                      }
                      className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                      type="submit"
                      className="w-full sm:w-auto mt-2 bg-green-600 text-white px-4 py-2 rounded-md font-semibold hover:bg-green-700 transition-colors"
                    >
                      Submit Review
                    </button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};