import enum


class UserRole(str, enum.Enum):
    USER = "user"
    ADMIN = "admin"


class LifeArea(str, enum.Enum):
    FINANCE = "finance"
    HEALTH = "health"
    WORK = "work"
    EDUCATION = "education"
    PERSONAL = "personal"
    RELATIONSHIPS = "relationships"
    WELLNESS = "wellness"
    OTHER = "other"


class JournalMood(str, enum.Enum):
    GREAT = "great"
    GOOD = "good"
    OKAY = "okay"
    BAD = "bad"
    TERRIBLE = "terrible"


class DocumentCategory(str, enum.Enum):
    PERSONAL = "personal"
    FINANCIAL = "financial"
    HEALTH = "health"
    EDUCATION = "education"
    WORK = "work"
    LEGAL = "legal"
    OTHER = "other"


class TaskStatus(str, enum.Enum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    BLOCKED = "blocked"
    REVIEW = "review"
    COMPLETED = "completed"


class TaskPriority(str, enum.Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"


class CalendarEventType(str, enum.Enum):
    TASK_DUE = "task_due"
    MEETING = "meeting"
    REMINDER = "reminder"
    MILESTONE = "milestone"
    DEADLINE = "deadline"
    HABIT = "habit"
    WORKOUT = "workout"


class AgentType(str, enum.Enum):
    PLATFORM = "platform"
    ADVISOR = "advisor"


class MessageRole(str, enum.Enum):
    USER = "user"
    ASSISTANT = "assistant"
    SYSTEM = "system"
    TOOL = "tool"


# ── Goal / Issue enums ───────────────────────────────────────────


class GoalStatus(str, enum.Enum):
    ACTIVE = "active"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    PAUSED = "paused"


class IssueStatus(str, enum.Enum):
    OPEN = "open"
    IN_PROGRESS = "in_progress"
    BLOCKED = "blocked"
    IN_REVIEW = "in_review"
    DONE = "done"
    CANCELLED = "cancelled"


class IssuePriority(str, enum.Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"


class IssueCommentRole(str, enum.Enum):
    USER = "user"
    AGENT = "agent"
    SYSTEM = "system"


# ── Notification / Feed enums ────────────────────────────────────


class NotificationType(str, enum.Enum):
    APPROVAL = "approval"
    REPORT = "report"
    REMINDER = "reminder"
    GOAL_UPDATE = "goal_update"
    ADVISOR_MESSAGE = "advisor_message"


class NotificationPriority(str, enum.Enum):
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class FeedEventType(str, enum.Enum):
    TASK_COMPLETE = "task_complete"
    TASK_STARTED = "task_started"
    FILE_CREATED = "file_created"
    STATUS_UPDATE = "status_update"
    APPROVAL_REQUEST = "approval_request"
    GOAL_PROGRESS = "goal_progress"
    JOURNAL_ENTRY = "journal_entry"
    HABIT_COMPLETE = "habit_complete"
