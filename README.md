# All Work – Production Dashboard

## Overview

A redesigned production management dashboard that helps managers identify overdue, blocked and upcoming work without manually scanning dozens of similar-looking tasks.

## Deployment

[ https://all-work-dashboard.vercel.app ]


## The three questions

1. What needs my attention right now?
2. What is due today or coming up next?
3. Who is working on what, and what is its current status?

## Design decisions

### What I removed

- Removed the original flat, equally weighted presentation of all tasks.
- Removed decorative navigation that did not contribute to the primary workflow.
- Removed unnecessary visual repetition.

### What I grouped

- Grouped overdue, blocked and urgent tasks into an attention-focused section.
- Grouped upcoming deadlines into a separate section.
- Grouped work items by their operational importance.
- Kept completed work accessible without allowing it to dominate the interface.

### What I moved

- Moved overdue and blocked tasks towards the top of the page.
- Moved summary metrics above the complete task list.
- Moved secondary task information into filters and task details.

### Why

The primary goal was to reduce the time required to identify problems and make decisions. The visual hierarchy prioritizes actionable information while preserving access to the complete dataset.

## Functionality

- Dynamic JSON data loading.
- Search and combined filters.
- Client, status, priority and owner filtering.
- Sorting by priority and due date.
- Light and dark themes.
- Responsive desktop and mobile layouts.
- Normal, empty and 5x overloaded scenarios.

## Technology

HTML, CSS and JavaScript.

## AI assistance

I used Claude as a development assistant to analyze the starter repository, explore the JSON data structure, propose the information hierarchy, implement parts of the interface and review edge cases.

I reviewed the generated code, tested the filtering and date logic, checked the responsive layouts and refined the implementation based on the assignment requirements.

## Running locally

```bash
python3 -m http.server 8000
```

Open http://localhost:8000.

