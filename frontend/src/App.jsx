import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

function App() {
  return (
    <BrowserRouter>
      {/* ScrollToTop도 넣고, 네비게이션바 넣기 */}
      <Routes>
        <Route path="/" element={<div className="p-10 text-2xl font-bold">프론트 프로젝트 준비</div>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;