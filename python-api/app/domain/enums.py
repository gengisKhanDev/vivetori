from enum import Enum


class Category(str, Enum):
    TECHNICAL = "TECHNICAL"
    BILLING = "BILLING"
    SALES = "SALES"
    OTHER = "OTHER"


class Sentiment(str, Enum):
    POSITIVE = "POSITIVE"
    NEUTRAL = "NEUTRAL"
    NEGATIVE = "NEGATIVE"
