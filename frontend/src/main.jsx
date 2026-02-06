import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// 운영 환경(Production)에서 모든 콘솔 로그를 비활성화합니다.
if (import.meta.env.MODE === 'production') {
  console.log = () => { };
  console.error = () => { };
  console.debug = () => { };
  console.info = () => { };
  console.warn = () => { };
}

createRoot(document.getElementById('root')).render(
  <App />
)
