import Notes from './Notes';

export function Favorites() {
  return <Notes favorite={1} title="Favorites" showCreate={false} />;
}

export function Archive() {
  return <Notes archived={1} title="Archive" showCreate={false} />;
}
