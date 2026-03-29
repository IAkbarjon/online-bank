import { Link } from 'react-router-dom';
import { Navbar, Container, Nav, Button } from 'react-bootstrap';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';

export default function Header() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const destination = user ? (user.roles?.name === 'employee' ? '/employee' : '/client') : '/auth';

  return (
    <Navbar expand="lg" className="mb-4 shadow-sm">
      <Container>
        <Navbar.Brand as={Link} to="/">Онлайн банк</Navbar.Brand>
        <Nav className="ms-auto align-items-center gap-2">
          <Nav.Link as={Link} to="/">Главная</Nav.Link>
          {!user && <Nav.Link as={Link} to="/auth">Войти</Nav.Link>}
          {user?.roles?.name === 'client' && (
            <>
              <Nav.Link as={Link} to="/client">Кабинет</Nav.Link>
              <Nav.Link as={Link} to="/client/apply">Новая заявка</Nav.Link>
              <Nav.Link as={Link} to="/client/payments">Выплаты</Nav.Link>
            </>
          )}
          {user?.roles?.name === 'employee' && (
            <>
              <Nav.Link as={Link} to="/employee">Кабинет</Nav.Link>
              <Nav.Link as={Link} to="/employee/pending">Ожидающие</Nav.Link>
            </>
          )}
          <Button
            variant="outline-secondary"
            size="sm"
            onClick={toggleTheme}
            title={theme === 'light' ? 'Темная тема' : 'Светлая тема'}
          >
            {theme === 'light' ? '🌙' : '☀️'}
          </Button>
          {user && (
            <Button variant="outline-secondary" size="sm" onClick={logout}>Выйти</Button>
          )}
        </Nav>
      </Container>
    </Navbar>
  );
}
