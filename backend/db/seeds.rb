# Seeds 10,000 employees (override with SEED_COUNT). Re-running replaces the
# existing employees with the same deterministic dataset.
abort "Refusing to replace employee data in production." if Rails.env.production?

count = Integer(ENV.fetch("SEED_COUNT", 10_000))
started = Process.clock_gettime(Process::CLOCK_MONOTONIC)

EmployeeSeeder.new(count:).call

elapsed = Process.clock_gettime(Process::CLOCK_MONOTONIC) - started
puts format("Seeded %<count>d employees in %<elapsed>.2fs", count: Employee.count, elapsed:)
