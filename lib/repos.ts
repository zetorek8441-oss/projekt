import { db } from "./db";
import { ordersRepo } from "./orders";
import { ApiError, tableRepo, type Repo } from "./repo";
import { drivers, vehicles, type ResourceKey } from "./schema";

// A vehicle or driver with a reserved job cannot be deleted; finished jobs keep their history.
const guard = (col: "vehicleId" | "driverId", what: string) => (id: number) => {
  const n = (db().prepare(`SELECT COUNT(*) AS n FROM orders WHERE ${col} = ? AND status IN ('przydzielone','w_trasie')`).get(id) as { n: number }).n;
  if (n > 0) throw new ApiError(409, `${what} ma ${n} aktywne zlecenie(a). Najpierw zmień przydział w tych zleceniach.`);
};

export const repos: Record<ResourceKey, Repo> = {
  vehicles: tableRepo(vehicles, { beforeRemove: guard("vehicleId", "Pojazd") }),
  drivers: tableRepo(drivers, { beforeRemove: guard("driverId", "Kierowca") }),
  orders: ordersRepo,
};
