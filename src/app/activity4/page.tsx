'use client';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { useEffect, useState, FormEvent, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

//Interfaces
interface Pokemon {
  name: string;
  url: string;
}
interface Review {
  id: number;
  review_text: string;
  created_at: string;
}

export default function PokemonReview() {
  const { user } = useAuth();
  const router = useRouter();
  
 
  const [allPokemon, setAllPokemon] = useState<Pokemon[]>([]); // Full list
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPokemon, setSelectedPokemon] = useState<string>('');
  const [selectedPokemonImage, setSelectedPokemonImage] = useState<string | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [sortBy, setSortBy] = useState<'pokemon_name' | 'created_at'>('created_at');
  const [newReviewText, setNewReviewText] = useState('');

  // Loading States
  const [loadingList, setLoadingList] = useState(true);
  const [loadingReviews, setLoadingReviews] = useState(false);

  // Initial Fetch for All Pokemon
  useEffect(() => {
    if (!user) {
      router.push('/');
    } else {
      fetchAllPokemon();
    }

  }, [user]);

  //Re-fetch reviews if sort order or selected Pokemon changes ---
  useEffect(() => {
    if (selectedPokemon) {
      fetchReviews(selectedPokemon);
    }

  }, [sortBy, selectedPokemon]);

  //list for efficient client-side filtering ---
  const filteredPokemon = useMemo(() => {
    return allPokemon.filter((p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [allPokemon, searchQuery]);

  //Data Fetching Functions
  const fetchAllPokemon = async () => {
    setLoadingList(true);
    try {
      const res = await fetch(`https://pokeapi.co/api/v2/pokemon?limit=151`); // Gen 1
      const data = await res.json();
      setAllPokemon(data.results);
    } catch (error) {
      console.error('Failed to fetch Pokemon list:', error);
      alert('Could not load Pokemon list.');
    } finally {
      setLoadingList(false);
    }
  };

  const fetchPokemonDetails = async (name: string) => {
    try {
      const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${name}`);
      const data = await res.json();
      setSelectedPokemonImage(data.sprites.front_default);
    } catch (error) {
      console.error('Failed to fetch Pokemon details:', error);
    }
  };

  const fetchReviews = async (name: string) => {
    if (!user) return;
    setLoadingReviews(true);
    try {
      const { data, error } = await supabase
        .from('pokemon_reviews')
        .select('*')
        .eq('user_id', user.id)
        .eq('pokemon_name', name)
        .order(sortBy, { ascending: sortBy === 'pokemon_name' });

      if (error) throw error;
      setReviews(data || []);
    } catch (error: any) {
    } finally {
      setLoadingReviews(false);
    }
  };


  const handlePokemonSelect = (name: string) => {
    setSelectedPokemon(name);
    setSelectedPokemonImage(null);
    setReviews([]);
    fetchPokemonDetails(name);

  };

  const handleAddReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !selectedPokemon || !newReviewText.trim()) return;

    try {
      const { error } = await supabase.from('pokemon_reviews').insert({
        user_id: user.id,
        pokemon_name: selectedPokemon,
        review_text: newReviewText.trim(),
      });
      if (error) throw error;
      setNewReviewText('');
      await fetchReviews(selectedPokemon); 
    } catch (error: any) {
      console.error('Error adding review:', error);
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
            Activity 4: Pokémon Review
          </h1>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
  
          <div className="md:col-span-1 bg-white p-6 rounded-lg shadow-lg h-full max-h-[80vh] flex flex-col">
            <h2 className="text-2xl font-semibold text-gray-800 mb-4">
              Find a Pokémon
            </h2>
            <input
              type="search"
              placeholder="Search (e.g., pikachu)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {loadingList && (
              <p className="text-center text-gray-500 mt-4">Loading list...</p>
            )}
            <ul className="grow mt-4 space-y-1 overflow-y-auto pr-2">
              {!loadingList &&
                filteredPokemon.map((p) => (
                  <li
                    key={p.name}
                    onClick={() => handlePokemonSelect(p.name)}
                    className={`p-3 rounded-md cursor-pointer capitalize transition-colors ${
                      selectedPokemon === p.name
                        ? 'bg-indigo-100 text-indigo-700 font-medium'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    {p.name}
                  </li>
                ))}
            </ul>
          </div>

    
          <div className="md:col-span-2">
            {!selectedPokemon ? (
              <div className="bg-white p-10 rounded-lg shadow-lg flex items-center justify-center h-full">
                <p className="text-xl text-gray-500">
                  Select a Pokémon from the list to see its reviews.
                </p>
              </div>
            ) : (
              <div className="bg-white p-6 rounded-lg shadow-lg">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            
                  <div className="w-32 h-32 bg-gray-100 rounded-full flex items-center justify-center shrink-0">
                    {selectedPokemonImage ? (
                      <img
                        src={selectedPokemonImage}
                        alt={selectedPokemon}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <p className="text-sm text-gray-500">Loading...</p>
                    )}
                  </div>
         
                  <div className="grow">
                    <h2 className="text-4xl font-bold text-gray-800 capitalize">
                      {selectedPokemon}
                    </h2>
                    <div className="mt-4">
                      <label htmlFor="sort" className="mr-2 text-sm font-medium text-gray-700">Sort reviews by:</label>
                      <select
                        id="sort"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as any)}
                        className="p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="created_at">Date</option>
                        <option value="pokemon_name">Name (A-Z)</option>
                      </select>
                    </div>
                  </div>
                </div>

          
                <form onSubmit={handleAddReview} className="mt-6">
                  <label htmlFor="reviewText" className="block text-lg font-medium text-gray-700 mb-2">
                    Add Your Review
                  </label>
                  <textarea
                    id="reviewText"
                    rows={3}
                    placeholder={`What do you think of ${selectedPokemon}?`}
                    value={newReviewText}
                    onChange={(e) => setNewReviewText(e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    type="submit"
                    className="mt-2 bg-green-600 text-white px-5 py-2 rounded-md font-semibold hover:bg-green-700 transition-colors disabled:bg-gray-400"
                    disabled={!newReviewText.trim()}
                  >
                    Submit Review
                  </button>
                </form>

          
                <div className="mt-8">
                  <h3 className="text-2xl font-semibold text-gray-700 mb-4 border-t border-gray-200 pt-4">
                    All Reviews
                  </h3>
                  {loadingReviews && (
                    <p className="text-gray-500">Loading reviews...</p>
                  )}
                  {!loadingReviews && reviews.length === 0 && (
                    <p className="text-gray-500">
                      No reviews found for {selectedPokemon}. Be the first!
                    </p>
                  )}
                  {!loadingReviews && reviews.length > 0 && (
                    <ul className="space-y-4 max-h-96 overflow-y-auto pr-2">
                      {reviews.map((review) => (
                        <li key={review.id} className="bg-gray-100 p-4 rounded-lg">
                          <p className="text-gray-800">{review.review_text}</p>
                          <p className="text-xs text-gray-500 mt-2">
                            {new Date(review.created_at).toLocaleString()}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}