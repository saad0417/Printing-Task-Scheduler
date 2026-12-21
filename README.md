# Printing Task Scheduler

Open `index.html` in a browser. The example is ready to run. Select **Run simulation** to replay it, or **Reset** to enter your own jobs. Nothing is sent to a printer.

Edit **Arrival** or **Pages** directly in a row. Choose another job’s position under **Order** to swap the two rows. Run again to update the results.

## How FCFS works

One printer handles one page per time unit. Jobs run to completion in arrival order. Ties follow the current queue order, which starts in entry order. The clock starts at 0 and any gap before the next job counts as idle time.

- Start = max(previous finish, arrival)
- Finish = start + pages
- Wait = start − arrival

## Viva example

Enter Report (2, 3), Notes (0, 4), Slides (2, 2) and Cover (12, 2), each as (arrival, pages).

Notes runs 0–4, Report 4–7, Slides 7–9, then Cover 12–14. Report wins the tie because it is above Slides in the queue. Slides waits 7 − 2 = 5 units. The printer is idle from 9 to 12, or **3 units**. Average wait is (0 + 2 + 5 + 0) / 4 = **1.75 units**.

Try swapping Report and Slides. Both still arrive at 2, but Slides now runs first among the two. The average wait falls to **1.50 units**.
