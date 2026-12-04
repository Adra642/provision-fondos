import './styles/main.css';
import { renderHome } from './views/home';

const root = document.getElementById('app');
if (root) renderHome(root);
