import { useLocation, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import LoginForm from '../components/LoginForm';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const destination = location.state?.from?.pathname || '/dashboard';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
      <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-7 shadow-xl">
          <LoginForm onSuccess={() => navigate(destination, { replace: true })} />
        </div>
      </div>
    </div>
  );
}
