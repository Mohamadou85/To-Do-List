import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import Login from './components/Login';
import Register from './components/Register';
import TodoList from './components/TodoList';

function App() {
  const { user } = useAuth();

  return (
    <Router>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/todos" /> : <Login />} />
        <Route path="/register" element={user ? <Navigate to="/todos" /> : <Register />} />
        <Route path="/todos" element={user ? <TodoList /> : <Navigate to="/login" />} />
        <Route path="/" element={<Navigate to={user ? "/todos" : "/login"} />} />
      </Routes>
    </Router>
  );
}

export default App;