import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import '../styles/home.css';

export default function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleCtaClick = () => {
    if (user === null) {
      navigate('/auth');
    } else {
      navigate(user.roles?.name === 'employee' ? '/employee' : '/client');
    }
  };

  const handleNavigateToPersonalAccount = () => {
    if (user) {
      navigate(user.roles?.name === 'employee' ? '/employee' : '/client');
    }
  };

  return (
    <div className="Home">
      <header>
        <div className="container">
          <h1 id="main-headline">Онлайн банк</h1>
        </div>
        <nav>
          <div onClick={handleNavigateToPersonalAccount} className={user ? 'cursor-pointer' : 'hidden'}>
            <div>Личный кабинет</div>
            <span>👤</span>
          </div>
        </nav>
      </header>

      <section className="hero">
        <div className="container">
          <h2>Кредиты на любые цели до 1 000 000₽</h2>
          <p>Одобрение за 5 минут | Ставка от 5,9%</p>
          <button className="cta-button" onClick={handleCtaClick}>
            Подать заявку
          </button>
        </div>
      </section>

      <div className="container">
        <section className="features">
          <div className="feature-card">
            <h3>📱 Онлайн форма заявки</h3>
            <p>Без посещения офиса банка</p>
          </div>
          <div className="feature-card">
            <h3>⚡ Быстрое решение</h3>
            <p>Ответ в течение 5 минут</p>
          </div>
          <div className="feature-card">
            <h3>💳 Любая история кредита</h3>
            <p>Выдаём даже с задержками платежей</p>
          </div>
        </section>
      </div>
    </div>
  );
}
