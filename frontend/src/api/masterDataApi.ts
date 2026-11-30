
import { api } from "./client";

export interface Category {
  id: string;
  name: string;
  is_it: boolean;
  requires_project: boolean;
  requires_trip: boolean;
  active: boolean;
}

export interface Currency {
  code: string;
  name: string;
  usd_rate: string;
  active: boolean;
}

export interface Project {
  id: string;
  name: string;
  active: boolean;
}

export interface Trip {
  id: string;
  name: string;
  active: boolean;
}

export interface MasterData {
  categories: Category[];
  currencies: Currency[];
  projects: Project[];
  trips: Trip[];
}

export async function getMasterData(
  signal?: AbortSignal
): Promise<MasterData> {

  const [
    categories,
    currencies,
    projects,
    trips,
  ] = await Promise.all([

    api.get<Category[]>(
      "/master-data/categories",
      { signal }
    ),

    api.get<Currency[]>(
      "/master-data/currencies",
      { signal }
    ),

    api.get<Project[]>(
      "/master-data/projects",
      { signal }
    ),

    api.get<Trip[]>(
      "/master-data/trips",
      { signal }
    ),

  ]);

  return {
    categories: categories.data,
    currencies: currencies.data,
    projects: projects.data,
    trips: trips.data,
  };
}
