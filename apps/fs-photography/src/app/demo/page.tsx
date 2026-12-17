import { permanentRedirect } from 'next/navigation';

/** The studio used to live here. It's the home page now; old links still work. */
export default function DemoRedirect() {
  permanentRedirect('/');
}
