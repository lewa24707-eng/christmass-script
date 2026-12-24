import { MotionConfig } from 'framer-motion';
import { ViralChristmasWish } from './components/ViralChristmasWish';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ViralChristmasWish />
    </MotionConfig>
  );
}
