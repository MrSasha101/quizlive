// Маршрутизація застосунку (React Router).
import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Button from './components/Button.jsx';
import { EmptyState } from './components/ui.jsx';
import Home from './pages/Home.jsx';
import { Login, Register } from './pages/Auth.jsx';
import Dashboard from './pages/Dashboard.jsx';
import QuizEditor from './pages/QuizEditor.jsx';
import HostGame from './pages/HostGame.jsx';
import Join from './pages/Join.jsx';
import Play from './pages/Play.jsx';
import History from './pages/History.jsx';
import GameDetails from './pages/GameDetails.jsx';

const guard = (el) => <ProtectedRoute>{el}</ProtectedRoute>;

export default function App() {
  return (
    <Routes>
      {/* Повноекранні сторінки */}
      <Route path="/" element={<Home />} />
      <Route path="/join" element={<Join />} />
      <Route path="/join/:pin" element={<Join />} />
      <Route path="/play" element={<Play />} />
      <Route path="/host/:quizId" element={guard(<HostGame />)} />

      {/* Сторінки з навігаційною панеллю */}
      <Route element={<Layout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={guard(<Dashboard />)} />
        <Route path="/quizzes/new" element={guard(<QuizEditor />)} />
        <Route path="/quizzes/:id/edit" element={guard(<QuizEditor />)} />
        <Route path="/history" element={guard(<History />)} />
        <Route path="/history/:id" element={guard(<GameDetails />)} />
        <Route path="*" element={<EmptyState title="Сторінку не знайдено" text="Можливо, посилання застаріло." action={<Button to="/">На головну</Button>} />} />
      </Route>
    </Routes>
  );
}
