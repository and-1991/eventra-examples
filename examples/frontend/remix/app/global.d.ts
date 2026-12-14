import "react";
declare module "react" {
  interface HTMLAttributes<T> {
    event?: string;
  }
}
