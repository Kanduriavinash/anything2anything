import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { AppShell } from './components/layout/AppShell';
import { AppProvider } from './context/AppContext';
import { CATEGORIES } from './data/categories';
import { CategoryPage } from './pages/CategoryPage';
import { DirectoryPage } from './pages/DirectoryPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { HomePage } from './pages/HomePage';
import { InfoPage } from './pages/InfoPage';
import { RecentPage } from './pages/RecentPage';
import { SettingsPage } from './pages/SettingsPage';
import { ToolPage } from './pages/ToolPage';

export function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppShell>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/tools" element={<DirectoryPage />} />
            <Route path="/tools/:slug" element={<ToolPage />} />
            <Route path="/recent" element={<RecentPage />} />
            <Route path="/favorites" element={<FavoritesPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/privacy" element={<InfoPage pageKind="privacy" />} />
            <Route path="/terms" element={<InfoPage pageKind="terms" />} />
            <Route path="/contact" element={<InfoPage pageKind="contact" />} />
            <Route path="/guides/:slug" element={<InfoPage pageKind="doc" />} />
            <Route path="/compare/:slug" element={<InfoPage pageKind="doc" />} />
            <Route path="/alternatives/:slug" element={<InfoPage pageKind="doc" />} />
            {CATEGORIES.map((cat) => (
              <Route
                key={cat.id}
                path={`/${cat.id}`}
                element={<CategoryPage categoryId={cat.id} />}
              />
            ))}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
        <Analytics />
      </AppProvider>
    </BrowserRouter>
  );
}

export default App;
