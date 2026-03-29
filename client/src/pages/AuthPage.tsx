import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { login, register } from '../lib/api';
import '../styles/auth.css';

export default function AuthPage() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    if (user) {
      navigate(user.roles?.name === 'employee' ? '/employee' : '/client', { replace: true });
    }
  }, [user, navigate]);

  function passwordVisibilityControl(swapFunction: (v: boolean) => void, value: boolean, focusElement: string) {
    swapFunction(!value);
    document.getElementById(focusElement)?.focus();
  }

  const goOverTransition = () => {
    if (isTransitioning) return;

    setIsTransitioning(true);

    setTimeout(() => {
      setIsLoginMode(!isLoginMode);
    }, 200);

    setTimeout(() => {
      setIsTransitioning(false);
    }, 1800);
  };

  return (
    <div className="Auth">
      <div className="auth-context">
        <div className={`context-rect ${isLoginMode ? '' : 'rect-state-signUp'}`}></div>

        <LoginForm
          isVisible={isLoginMode && !isTransitioning}
          passwordVisibilityControl={passwordVisibilityControl}
          goOverTransition={goOverTransition}
          setUser={setUser}
          navigate={navigate}
        />

        <div className={`auth-login auth-meeting ${isLoginMode && !isTransitioning ? '' : 'auth-hide'}`}>
          <h1 className="auth-main-text">
            <div>ДОБРО</div>
            <div>ПОЖАЛОВАТЬ!</div>
          </h1>
          <div className="auth-plain-text">
            <div>Рады видеть вас</div>
            <div>в нашем банке. Если</div>
            <div>вам нужна помощь,</div>
            <div>мы здесь, чтобы</div>
            <div>вам помочь</div>
          </div>
        </div>

        <div className={`auth-signUp auth-meeting ${!isLoginMode && !isTransitioning ? '' : 'auth-hide'}`}>
          <div className="auth-main-text">
            <div>ПРИСОЕДИНЯЙТЕСЬ!</div>
          </div>
          <div className="auth-plain-text">
            <div>Мы рады приветствовать</div>
            <div>вас. Если вам нужна</div>
            <div>помощь, не стесняйтесь</div>
            <div>обращаться к нам.</div>
          </div>
        </div>

        <SignUpForm
          isVisible={!isLoginMode && !isTransitioning}
          passwordVisibilityControl={passwordVisibilityControl}
          goOverTransition={goOverTransition}
          setUser={setUser}
          navigate={navigate}
        />

        <div className="auth-back-button" onClick={() => navigate('/', { replace: true })} title="Вернуться на главную">
          ← Назад
        </div>
      </div>
    </div>
  );
}

function LoginForm({ isVisible, passwordVisibilityControl, goOverTransition, setUser, navigate }: any) {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await login({ email, password });
      setUser(result);
      navigate(result.roles?.name === 'employee' ? '/employee' : '/client', { replace: true });
    } catch (err) {
      setError((err as Error).message || 'Ошибка входа');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className={`auth-form auth-login ${isVisible ? '' : 'auth-hide'}`} onSubmit={handleSubmit}>
      <h1 className="auth-main-text">Вход</h1>

      <div className="auth-row">
        <input
          required
          type="email"
          id="login-email"
          placeholder=""
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={loading}
        />
        <label htmlFor="login-email">Email</label>
      </div>

      <div className="auth-row">
        <input
          required
          type={showPassword ? 'text' : 'password'}
          id="login-password"
          placeholder=""
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={loading}
        />
        <label htmlFor="login-password">Пароль</label>
        <button
          type="button"
          id="login-password-visibility"
          className="auth-password-visibility"
          onClick={() => passwordVisibilityControl(setShowPassword, showPassword, 'login-password')}
          title={showPassword ? 'Скрыть' : 'Показать'}
        >
          {showPassword ? '✓' : '○'}
        </button>
      </div>

      {error && <div className="auth-error-message">{error}</div>}

      <button type="submit" disabled={loading} className="auth-submit-btn">
        {loading ? 'Вход...' : 'Войти'}
      </button>

      <div>
        <div className="auth-transition-hint">Нет аккаунта?</div>
        <div className="auth-transition-link" onClick={() => goOverTransition()}>
          Регистрация
        </div>
      </div>
    </form>
  );
}

function SignUpForm({ isVisible, passwordVisibilityControl, goOverTransition, setUser, navigate }: any) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Проверка возраста
    if (!birthDate) {
      setError('Укажите дату рождения');
      return;
    }

    const birth = new Date(birthDate);
    const today = new Date();
    const age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      if (age - 1 < 18) {
        setError('Вы должны быть старше 18 лет');
        return;
      }
    } else if (age < 18) {
      setError('Вы должны быть старше 18 лет');
      return;
    }

    if (password !== confirmPassword) {
      setError('Пароли не совпадают');
      return;
    }

    setLoading(true);

    try {
      const result = await register({ email, password, fullName, birthDate });
      setUser(result);
      navigate(result.roles?.name === 'employee' ? '/employee' : '/client', { replace: true });
    } catch (err) {
      setError((err as Error).message || 'Ошибка регистрации');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className={`auth-form auth-signUp ${isVisible ? '' : 'auth-hide'}`} onSubmit={handleSubmit}>
      <h1 className="auth-main-text">Регистрация</h1>

      <div className="auth-row">
        <input
          required
          type="text"
          id="signup-fullname"
          placeholder=""
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          disabled={loading}
        />
        <label htmlFor="signup-fullname">ФИО</label>
      </div>

      <div className="auth-row">
        <input
          required
          type="email"
          id="signup-email"
          placeholder=""
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={loading}
        />
        <label htmlFor="signup-email">Email</label>
      </div>

      <div className="auth-row">
        <input
          required
          type="date"
          id="signup-birthdate"
          placeholder=""
          value={birthDate}
          onChange={(e) => setBirthDate(e.target.value)}
          disabled={loading}
        />
        <label htmlFor="signup-birthdate">Дата рождения</label>
      </div>

      <div className="auth-row">
        <input
          required
          type={showPassword ? 'text' : 'password'}
          id="signup-password"
          placeholder=""
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={6}
          disabled={loading}
        />
        <label htmlFor="signup-password">Пароль</label>
        <button
          type="button"
          id="signup-password-visibility"
          className="auth-password-visibility"
          onClick={() => passwordVisibilityControl(setShowPassword, showPassword, 'signup-password')}
          title={showPassword ? 'Скрыть' : 'Показать'}
        >
          {showPassword ? '✓' : '○'}
        </button>
      </div>

      <div className="auth-row">
        <input
          required
          type={showConfirmPassword ? 'text' : 'password'}
          id="signup-confirm-password"
          placeholder=""
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          minLength={6}
          disabled={loading}
        />
        <label htmlFor="signup-confirm-password">Повтор пароля</label>
        <button
          type="button"
          id="signup-confirm-password-visibility"
          className="auth-password-visibility"
          onClick={() => passwordVisibilityControl(setShowConfirmPassword, showConfirmPassword, 'signup-confirm-password')}
          title={showConfirmPassword ? 'Скрыть' : 'Показать'}
        >
          {showConfirmPassword ? '✓' : '○'}
        </button>
      </div>

      {error && <div className="auth-error-message">{error}</div>}

      <button type="submit" disabled={loading} className="auth-submit-btn">
        {loading ? 'Регистрация...' : 'Зарегистрироваться'}
      </button>

      <div>
        <div className="auth-transition-hint">Уже есть аккаунт?</div>
        <div className="auth-transition-link" onClick={() => goOverTransition()}>
          Вход
        </div>
      </div>
    </form>
  );
}
