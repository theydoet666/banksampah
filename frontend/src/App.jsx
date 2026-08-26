import { useEffect } from 'react';
import AppRouter from './routes/index.jsx';
import { supabase } from './services/supabaseClient.js';

export default function App() {
  useEffect(() => {
    supabase.from('system_settings').select('logo_url').limit(1).maybeSingle().then(({ data }) => {
      if (data && data.logo_url) {
        let link = document.querySelector("link[rel~='icon']");
        if (!link) {
          link = document.createElement('link');
          link.rel = 'icon';
          document.head.appendChild(link);
        }
        link.href = data.logo_url;
      }
    }).catch(() => {});
  }, []);

  return <AppRouter />;
}
