import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { authApi, favoritesApi, setAuthUser } from '../services/api';
import toast from 'react-hot-toast';

const AppContext = createContext(null);

const STORAGE_KEY = 'favstore_user';

export function AppProvider({ children }) {
  const [user, setUser]             = useState(null);
  const [favorites, setFavorites]   = useState(new Set());
  const [allProducts, setAllProducts] = useState([]); // todos os produtos da Fake Store
  const [authLoading, setAuthLoading] = useState(true);

  // Carrega apenas joias para uso global (FavoritesPage)
  useEffect(() => {
    fetch('https://fakestoreapi.com/products/category/jewelery')
      .then(r => r.json())
      .then(data => setAllProducts(data))
      .catch(() => {});
  }, []);

  // Recupera sessão salva
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setUser(parsed);
        setAuthUser(parsed);
        loadFavorites(parsed.id);
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    setAuthLoading(false);
  }, []);

  const loadFavorites = useCallback(async (userId) => {
    try {
      const { data } = await favoritesApi.list(userId);
      const ids = data.map(f => f.id ?? f.productId);
      setFavorites(new Set(ids));
    } catch { /* backend pode estar offline */ }
  }, []);

  const register = useCallback(async ({ name, email }) => {
    const { data } = await authApi.register({ name, email });
    persist(data);
    return data;
  }, []);

  const persist = (userData) => {
    setUser(userData);
    setAuthUser(userData);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(userData));
    loadFavorites(userData.id);
  };

  const logout = useCallback(() => {
    setUser(null);
    setFavorites(new Set());
    setAuthUser(null);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  const toggleFavorite = useCallback(async (product) => {
    const isFav = favorites.has(product.id);
    if (isFav) {
      setFavorites(prev => { const s = new Set(prev); s.delete(product.id); return s; });
      toast.success('Removido dos salvos');
      // Chame favoritesApi.remove(user.id, product.id) quando backend estiver pronto
    } else {
      setFavorites(prev => new Set([...prev, product.id]));
      toast.success('Adicionado aos salvos!');
      // Chame favoritesApi.add(user.id, product.id) quando backend estiver pronto
    }
  }, [favorites]);

  return (
    <AppContext.Provider value={{
      user, authLoading,
      favorites,
      allProducts,   // ← exportado para FavoritesPage usar
      register, logout,
      toggleFavorite,
      loadFavorites,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);