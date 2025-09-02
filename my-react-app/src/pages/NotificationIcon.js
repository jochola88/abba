// import React from 'react';

const NotificationIcon = ({ count }) => {
  return (
    <div className="notification-container">
      <i className="ri-notification-fill c-notification-fill"></i>
      {count > 0 && <span className="notification-badge">{count}</span>}
    </div>
  );
};

export default NotificationIcon;