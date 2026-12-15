import DashboardLayout from '../../layouts/DashboardLayout';
import CommandPalette from './CommandPalette';

export default function AppLayout({ children }) {
  return (
    <DashboardLayout>
      <CommandPalette />
      {children}
    </DashboardLayout>
  );
}
