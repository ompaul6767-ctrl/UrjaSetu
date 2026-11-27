
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import RegisterForm from '../components/RegisterForm';

export default function Register() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />

      <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-7 shadow-xl">
          <RegisterForm
            onSuccess={() => navigate('/dashboard', { replace: true })}
          />
        </div>
      </div>
    </div>
  );
}
