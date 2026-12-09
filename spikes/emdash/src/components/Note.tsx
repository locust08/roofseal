type Edit = Record<string, unknown>;
type Props = {
  title: string;
  photo?: { src?: string; alt?: string };
  points?: { text: string }[] | null;
  edit?: Edit;
  photoEdit?: Edit;
  pointsEdit?: Edit;
};

export function Note({ title, photo, points, edit, photoEdit, pointsEdit }: Props) {
  return (
    <main>
      <h1 {...edit}>{title}</h1>
      <figure {...photoEdit}>{photo?.src && <img src={photo.src} alt={photo.alt} width={300} />}</figure>
      <ul {...pointsEdit}>{(points ?? []).map((point) => <li key={point.text}>{point.text}</li>)}</ul>
    </main>
  );
}
