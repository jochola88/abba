import React, { useEffect, useState } from 'react';

function timeSince(date) {
  const seconds = Math.floor((new Date() - new Date(date)) / 1000);

  const intervals = [
    { label: 'year', seconds: 31536000 },
    { label: 'month', seconds: 2592000 },
    { label: 'week', seconds: 604800 },
    { label: 'day', seconds: 86400 },
    { label: 'hour', seconds: 3600 },
    { label: 'minute', seconds: 60 },
    { label: 'second', seconds: 1 },
  ];

  for (const { label, seconds: intervalSeconds } of intervals) {
    const count = Math.floor(seconds / intervalSeconds);
    if (count >= 1) {
      return `${count} ${label}${count > 1 ? 's' : ''} ago`;
    }
  }

  return 'just now';
}

const TimeSincePost = ({ postDate }) => {
  const [timeAgo, setTimeAgo] = useState(timeSince(postDate));

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeAgo(timeSince(postDate));
      console.log(postDate);
    }, 60000); // update every 60s

    return () => clearInterval(interval);
  }, [postDate]);

  return <span>{timeAgo}</span>;
};

export default TimeSincePost;