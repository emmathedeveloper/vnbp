// import { Connection, Node } from "@xyflow/react"
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}


// export function applyEdgeCustomization(nodes: Node[] , connection: Connection){
//
// }

export const dereference = <T = any>(data: T) : T => JSON.parse(JSON.stringify(data))

export const valueIsReference = (value: any) => value && typeof value == 'string' && value.includes(':output:')


export function stringToHex(str: string): `0x${string}` {
  const hex = Array.from(new TextEncoder().encode(str))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `0x${hex}`;
}

export function hexToString(hex: string): string {
  const clean = hex.startsWith('0x') ? hex.slice(2) : hex;
  const bytes = new Uint8Array(
    (clean.match(/.{1,2}/g) ?? []).map((h) => parseInt(h, 16))
  );
  return new TextDecoder().decode(bytes);
}

export function bytesToMB(bytes: number): string {
	// Check if the input is not valid
	if (isNaN(bytes) || bytes < 0) {
		throw new Error(
			"Invalid input: Please provide a non-negative number of bytes.",
		);
	}

	// Convert bytes to MB and round it to two decimal places
	const mb = Math.floor(bytes / (1024 * 1024));
	return mb.toFixed(2);
}
