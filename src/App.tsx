import React from 'react';
import { TeamSyncProvider, useTeamSync } from './context/TeamSyncContext';
import { AuthPage } from './components/AuthPage';
import { StudentShell } from './components/student/StudentShell';
import { FacultyReadOnlyPortal } from './components/faculty/FacultyReadOnlyPortal';

const TeamSyncRouter: React.FC = () => {
  const { currentUser } = useTeamSync();

  if (!currentUser) {
    return <AuthPage />;
  }

  if (currentUser.role === 'faculty') {
    return <FacultyReadOnlyPortal facultyUser={currentUser} />;
  }

  return <StudentShell student={currentUser} />;
};

export function App() {
  return (
    <TeamSyncProvider>
      <TeamSyncRouter />
    </TeamSyncProvider>
  );
}

export default App;
