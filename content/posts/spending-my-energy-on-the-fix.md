---
title: Spending My Energy on the Fix
date: 2026-12-08
summary: "How I stopped complaining about constant outages as a startup's only dev, and the two questions and five-step playbook I use for every fire."
tags: [tech-leadership, career, startup, incident-response, kubernetes, aws]
cover: /covers/spending-my-energy-on-the-fix.svg
---

Every incident comes with the same tank of fuel: the energy you have that day. You can burn it on complaining or you can burn it on the fix, but you cannot burn it twice. For about three years, I burned most of mine on the wrong one.

This is the third post of a series about becoming a tech lead with no one above you. In [When the Only Dev Becomes the Lead](/blog/when-the-only-dev-becomes-the-lead/) I wrote about handing work over, and in [Paying Down My Feedback Debt](/blog/paying-down-my-feedback-debt/) about the conversations I avoided. This one is about something that came before both: how I stopped wasting energy on the chaos and started spending it on the problems.

The common advice for a chaotic environment is to fix the environment: better processes, fewer fires, more people. That advice is right, but it takes months, and the fires do not wait for it. Until the environment changes, the only thing you control is where your energy goes during each fire.

In my case, those were the years between 2021 and 2023, when I was the only developer of a startup and something broke almost every day. I call the lesson the fuel for the fix, and the short version is: energy spent complaining is energy taken from the fix.

We will go in five parts. First the years when I built everything while it broke, then where my energy was really going, then how I got used to the chaos, then one outage that shows the difference, and in the end the two questions and the playbook I use for every fire today.

## Building Everything While It Broke

From 2021 to 2023, the startup's product was a WhatsApp integration platform, with messaging and chatbots, built from scratch by one developer and before AI could write any of it. Every bug, every deploy and every outage went through me, while I still had features to ship.

### Shipping Features and Answering Support

Since I was the only developer, I was also the last stop for every support ticket. We did not use Slack yet, so every problem reached me as a WhatsApp message, and just hearing the notification sound made me anxious, because I already knew what it was: something was down again. I coded in the morning, answered a customer at noon and went back to the code with half my head still in the problem. In a normal month the platform went down about ten times, easily, and each outage interrupted whatever I was building.

### Learning Infrastructure the Hard Way

Most of those outages were performance problems I had built myself without knowing. A cache that was read all the time lived in Redis as one big JSON string, so every read ran `JSON.parse` and every write ran `JSON.stringify` on the whole thing. Some services were never designed to run as more than one copy, so we could not scale them horizontally, and some database queries were slow enough to take a page down. I also created a Kubernetes cluster without knowing Kubernetes, and I learned how its load balancer works on the day it broke.

![Who Caused This Bug Meme](/posts/spending-my-energy-on-the-fix/who-caused-this-bug.webp "Most of the time, the ghost behind the outage was me.")

### Debugging Without Logs

At first there were no centralized logs either. To understand an error, I had to open a shell inside a Kubernetes pod and read its output, one pod at a time, hoping the problem was still there. Today we use OpenTelemetry and following a request across services takes minutes, but back then most of an incident was spent just finding where to look.

## Burning the Fuel on Complaints

The chaos was real, but my reaction to it made every incident heavier. Each new problem felt personal, and I spent the first part of every incident fighting the situation instead of the problem.

### The "Here We Go Again" Loop

I did not complain much out loud. I complained inside: "again? this broke again?", over and over, while I opened the dashboards. That loop kept me anxious and, worse, kept me one step away from the fix, because part of my head was busy with how unfair it was instead of asking what had changed.

![Here We Go Again Meme](/posts/spending-my-energy-on-the-fix/here-we-go-again.webp "The line that played in my head before I even opened the logs.")

### Why an Incident Costs Twice

Keep in mind that an incident already has a price: the time to find the cause and fix it. Complaining adds a second bill on top of the first one, paid in focus, and you pay it exactly when you have the least focus to spare. So, the lesson of this part: the problem takes its share of your energy no matter what, but the complaint is the share you choose to give away.

## Getting Used to the Chaos

Getting out of the complaint loop did not come from one decision. It came slowly, one solved problem at a time, until the next problem stopped looking like a threat.

### Solving One Problem at a Time

Every time I fixed something I had never seen before, I got a little more sure that I could fix the next one. After enough of them, I stopped replaying the "again?" and went straight to "what now?", because I had learned that whatever broke, I would find a way to solve it.

![This Is Fine Meme](/posts/spending-my-energy-on-the-fix/this-is-fine.webp "Calm in the middle of the fire, except this time I was the one putting it out.")

### Going Deep Into Code I Did Not Write

A lot of those problems lived in other people's code. We connected to WhatsApp through a third-party library for its unofficial API, so when messages failed, I read the library's code until I understood it. The same happened with BullMQ, the queue we used: some jobs got stuck forever and blocked every message of a customer, and others went out of order because of a bug in the library.

### What It Did for My Seniority

Looking back, those years made me grow faster than any other period of my career. I learned to reason about a problem faster, to find my way in codebases I did not know, and to start without someone telling me where (which was useful, since there was no one to tell me).

## The Outage With Nothing in the Logs

The clearest proof of the change is an outage from January 2024. By then I was no longer the only developer and I no longer lived in the complaint loop, but the platform could still surprise us.

### The Day Before

On a Monday morning, every customer was disconnected. A proxy we depend on had gone down overnight, and even after the vendor fixed it, the accounts reconnected and dropped again. It took ten hypotheses, tested one at a time, to find the real cause: a reconnection routine with no error handling and a slow Redis query that ran again and again.

### DNS Errors With Nothing Behind Them

The next morning, our services started to fail every time they called AWS, with `getaddrinfo EAI_AGAIN` errors, which means a DNS lookup failed. CPU was fine, memory was fine, and the logs showed nothing else. The first time this happened, the errors stopped by themselves after about five hours, and I never found out why. The second time, they lasted about two days.

We restarted every machine and CoreDNS, the service that answers DNS lookups inside a Kubernetes cluster, and nothing changed. Turning the main API off and bringing it back one copy at a time made the errors stop for a while, and then they came back. AWS support suggested opening UDP port 53 in the nodes' security group, which we did, with no effect.

### Scaling the Piece I Suspected

Since every error was a DNS error, and every DNS lookup in the cluster went through CoreDNS, I suspected it even without a clear reason. We ran 2 replicas of CoreDNS, so I scaled it to 6, and the errors stopped right away. I did not know why yet, but the customers were working again, and that bought the time to find out.

### Finding the Limit Nobody Mentions

The reason showed up in the DNS metrics of that day. AWS limits each network interface (ENI) to 1024 packets per second to its DNS resolver, and it drops anything above that. With each CoreDNS replica on a different machine, our 2 replicas could send about 2,000 packets per second, and that morning the traffic got close to 4,000.

![CoreDNS Requests Graph](/posts/spending-my-energy-on-the-fix/coredns-requests.webp "The spike that crossed the 2 kp/s line was the whole incident.")

That also explained the empty logs: AWS drops those packets at the network interface, so they never reach the DNS query logs. And the traffic was high because Node.js does not cache DNS lookups on its own, so every call to AWS asked CoreDNS again. With 6 replicas we had room for about 6,000 packets per second against a normal 1,500, and I added an alert for when DNS requests grow too much. That outage never came back.

So, the lesson of this part: it took two days, but none of that time went into complaining. Every hour went into the next hypothesis.

## Two Questions for Every Fire

When something breaks today, I do not ask why it is happening to me. I ask two questions, after choosing which fire comes first, and the rest of the process follows from them.

### Choosing Which Fire Comes First

When several problems arrive at once, I sort them by impact. First anything that affects the whole platform, then anything that hits a strategic customer or stops a customer's operation. Everything else waits, even when it is louder.

### Treating Now, Curing Later

For the fire I picked, the first question is: what can I do, as fast as possible, to unblock the customer's operation? The second one runs in parallel: what has to change so this problem never comes back? In the DNS outage, scaling CoreDNS was the treatment, and understanding the limit and adding the alert was the cure. I borrow the words from medicine on purpose: the treatment stops the bleeding, and the cure comes once the patient is stable.

### Writing the Next Hypothesis Instead of the Complaint

Even before I had a name for it, I worked through every incident in a loop: a hypothesis, an action to test it and the result. That loop is what replaced the complaint, because there is always a next hypothesis to write instead of another "again?". Later I turned it into a problem-solving playbook for the team, in five steps.

```markdown title="problem-solving-playbook.md" collapsed
# Problem-Solving Playbook

## Step 1: Reported Problem

- What is the expected behavior of the system?
- What is the current behavior?
- If possible, how can we reproduce the error?

## Step 2: Examination

Gather as much information about the problem as you can.

- Where does the problem happen?
- What are the symptoms?
- What do the logs, traces and metrics say?

## Step 3: Diagnosis

List hypotheses for the possible causes.

- Ask other people for their opinion.
- Check recent code changes.

## Step 4: Test

Test the hypotheses to find the cause.

- Try the obvious hypotheses first.
- Be careful not to run a test the wrong way.
- Run one test at a time.

## Step 5: Treatment and Cure

- Once you find the root cause, apply a quick treatment, then plan the cure.
- Document the problem: what it was, why it happened, the treatment and the cure.
```

One case from the playbook shows the shape. The dashboard, which usually opens in seconds, took minutes. The examination found database timeouts in the API logs and a contacts query filtered by creation date running nonstop, which looked like an export. The diagnosis: a customer with more than 50,000 contacts was exporting all of them, filtered by a column with no index. The test was to block exports for that customer only, and the database went back to normal. The treatment was an index on that column and a limit of 1,000 contacts per export, and the cure, a better design for large exports, went to the backlog.

### Looking at the Graphs First

Today the first minutes of an incident look the same every time. I open a Grafana dashboard that puts our main applications side by side, and together with the OpenTelemetry logs it tells me which piece is failing. Then I go into that piece to understand what is happening there, and when the piece is a database, Performance Insights on AWS usually points to the slow query.

### Handing the Fires to the Team

I no longer take every fire myself. A developer who grew from junior to mid-level handles support now, and the one who became my right hand takes the complex incidents, including when I am away. What I try to pass on is less a list of fixes and more a way of thinking: unblock the customer first, cure the problem after, and spend no fuel on the complaint.

## Where to Go Next

If you work somewhere that breaks every day, the chaos will probably not end this month, but where your energy goes can change today. Start this week: next time something breaks, write your first hypothesis before your first complaint.

## References

- [How can I determine whether my DNS queries to the Amazon provided DNS server are failing due to VPC DNS throttling?](https://repost.aws/knowledge-center/vpc-find-cause-of-failed-dns-queries), AWS re:Post
- [Monitoring EKS workloads for network performance issues](https://docs.aws.amazon.com/eks/latest/best-practices/monitoring_eks_workloads_for_network_performance_issues.html), Amazon EKS Best Practices
- [Fixing DNS in Node.js](https://httptoolkit.com/blog/configuring-nodejs-dns/), HTTP Toolkit
- [When the Only Dev Becomes the Lead](/blog/when-the-only-dev-becomes-the-lead/)
- [Paying Down My Feedback Debt](/blog/paying-down-my-feedback-debt/)
