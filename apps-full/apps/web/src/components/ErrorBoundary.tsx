import { Component, type ReactNode } from "react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";

type Props = { children: ReactNode };
type State = { error?: Error };

export class ErrorBoundary extends Component<Props, State> {
  state: State = {};

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    // eslint-disable-next-line no-console
    console.error("Unhandled render error", error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <main className="grid min-h-screen place-items-center p-4">
          <Card className="max-w-md p-6 text-center">
            <p className="text-xs font-bold uppercase text-red-600">Something went wrong</p>
            <h1 className="mt-2 text-xl font-black text-ink">This screen hit an unexpected error.</h1>
            <p className="mt-2 text-sm text-slate-600">Try reloading the page. If this keeps happening, contact support.</p>
            <Button className="mt-4" onClick={() => window.location.reload()}>
              Reload
            </Button>
          </Card>
        </main>
      );
    }
    return this.props.children;
  }
}
