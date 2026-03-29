import { Container, Card } from 'react-bootstrap';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <Container>
      <Card className="p-4 text-center">
        <h4>Страница не найдена</h4>
        <p>Похоже, вы попали на несуществующую страницу.</p>
        <Link to="/">Вернуться на главную</Link>
      </Card>
    </Container>
  );
}
