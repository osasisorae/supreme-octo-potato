/*
 * Maze Environment: Re-exports the existing Simulation page at the /simulation/maze route
 */
import Simulation from "./Simulation";

export default function MazeEnvironment() {
  return <Simulation />;
}
