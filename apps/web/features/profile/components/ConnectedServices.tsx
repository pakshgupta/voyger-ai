import type { ConnectedService } from "../types";

interface Props {
  services: ConnectedService[];
}

export function ConnectedServices({ services }: Props) {
  return (
    <section className="mx-auto max-w-6xl px-6 py-24">
      <div className="mb-16">
        <h2 className="text-5xl font-bold">Connected Services</h2>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {services.map((service) => (
          <div
            key={service.id}
            className="flex items-center justify-between rounded-[28px] bg-white p-8 shadow-sm"
          >
            <div className="flex items-center gap-5">
              <div className="text-3xl">{service.logo}</div>

              <div className="text-xl font-semibold">{service.name}</div>
            </div>

            <div
              className={
                service.connected
                  ? "font-semibold text-green-600"
                  : "text-muted-foreground"
              }
            >
              {service.connected ? "Connected" : "Not Connected"}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
